import { beforeEach, describe, expect, test } from "bun:test";
import { clearRegisteredAccountCaches } from "../cache.js";
import { fetchBuddyChatBar } from "./chatbar.js";
import type { LineClient } from "./types.js";

const ACCOUNT_ID = "acc-a";
const OTHER_ACCOUNT_ID = "acc-b";
const BUDDY_MID = "u00000000000000000000000000000abc";

function fakeClient(overrides: {
  detail?: unknown;
  chatBar?: unknown;
  detailError?: Error;
  chatBarError?: Error;
  calls?: { detail: unknown[]; chatBar: unknown[] };
}): LineClient {
  const calls = overrides.calls ?? { detail: [], chatBar: [] };
  const buddy = {
    getBuddyDetailWithPersonal: async (arg: unknown) => {
      calls.detail.push(arg);
      if (overrides.detailError) throw overrides.detailError;
      return overrides.detail;
    },
    getBuddyChatBarV2: async (arg: unknown) => {
      calls.chatBar.push(arg);
      if (overrides.chatBarError) throw overrides.chatBarError;
      return overrides.chatBar;
    },
  };
  return { base: { buddy } } as unknown as LineClient;
}

const detailWithMenu = {
  buddyDetail: { showRichMenu: true, richMenuRevision: 1798089543 },
  personalDetail: { richMenuId: "richmenu-abc" },
};

const chatBar = {
  barItems: [],
} as unknown as import("@vyline-dev/protocol/line-types").BuddyChatBar;

describe("fetchBuddyChatBar", () => {
  beforeEach(() => {
    clearRegisteredAccountCaches(ACCOUNT_ID);
    clearRegisteredAccountCaches(OTHER_ACCOUNT_ID);
  });

  test("2段呼びでチャットバーを返す", async () => {
    const calls: { detail: unknown[]; chatBar: unknown[] } = { detail: [], chatBar: [] };
    const client = fakeClient({ detail: detailWithMenu, chatBar, calls });
    const result = await fetchBuddyChatBar(ACCOUNT_ID, client, BUDDY_MID);
    expect(result).toEqual({
      showRichMenu: true,
      richMenuId: "richmenu-abc",
      chatBar,
      fetched: true,
    });
    expect(calls.detail).toEqual([{ buddyMid: BUDDY_MID, attributeSet: ["RICH_MENU_ID"] }]);
    expect(calls.chatBar).toEqual([
      {
        request: {
          buddyMid: BUDDY_MID,
          chatBarRevision: 1798089543,
          richMenuId: "richmenu-abc",
        },
      },
    ]);
  });

  test("showRichMenu が false でも richMenuId が無ければ getBuddyChatBarV2 を呼ばない", async () => {
    const calls: { detail: unknown[]; chatBar: unknown[] } = { detail: [], chatBar: [] };
    const client = fakeClient({
      detail: {
        buddyDetail: { showRichMenu: false, richMenuRevision: 0 },
        personalDetail: { richMenuId: "" },
      },
      chatBar,
      calls,
    });
    const result = await fetchBuddyChatBar(ACCOUNT_ID, client, BUDDY_MID);
    expect(result).toEqual({ showRichMenu: false, richMenuId: null, chatBar: null, fetched: true });
    expect(calls.chatBar).toEqual([]);
  });

  test("showRichMenu が false でも richMenuId があれば getBuddyChatBarV2 を呼ぶ", async () => {
    const calls: { detail: unknown[]; chatBar: unknown[] } = { detail: [], chatBar: [] };
    const client = fakeClient({
      detail: {
        buddyDetail: { showRichMenu: false, richMenuRevision: 1798089543 },
        personalDetail: { richMenuId: "richmenu-abc" },
      },
      chatBar,
      calls,
    });
    const result = await fetchBuddyChatBar(ACCOUNT_ID, client, BUDDY_MID);
    expect(result).toEqual({
      showRichMenu: false,
      richMenuId: "richmenu-abc",
      chatBar,
      fetched: true,
    });
    expect(calls.chatBar).toEqual([
      {
        request: {
          buddyMid: BUDDY_MID,
          chatBarRevision: 1798089543,
          richMenuId: "richmenu-abc",
        },
      },
    ]);
  });

  test("richMenuId が無ければ getBuddyChatBarV2 を呼ばない", async () => {
    const calls: { detail: unknown[]; chatBar: unknown[] } = { detail: [], chatBar: [] };
    const client = fakeClient({
      detail: {
        buddyDetail: { showRichMenu: true, richMenuRevision: 1798089543 },
        personalDetail: { richMenuId: "" },
      },
      chatBar,
      calls,
    });
    const result = await fetchBuddyChatBar(ACCOUNT_ID, client, BUDDY_MID);
    expect(result).toEqual({ showRichMenu: true, richMenuId: null, chatBar: null, fetched: true });
    expect(calls.chatBar).toEqual([]);
  });

  test("getBuddyDetailWithPersonal の失敗は例外にせず null を返す", async () => {
    const client = fakeClient({ detailError: new Error("TalkException") });
    const result = await fetchBuddyChatBar(ACCOUNT_ID, client, BUDDY_MID);
    expect(result).toEqual({
      showRichMenu: false,
      richMenuId: null,
      chatBar: null,
      fetched: false,
    });
  });

  test("getBuddyChatBarV2 の失敗は例外にせず richMenuId だけ返す", async () => {
    const client = fakeClient({ detail: detailWithMenu, chatBarError: new Error("TalkException") });
    const result = await fetchBuddyChatBar(ACCOUNT_ID, client, BUDDY_MID);
    expect(result).toEqual({
      showRichMenu: true,
      richMenuId: "richmenu-abc",
      chatBar: null,
      fetched: false,
    });
  });

  test("取得に成功したあと detail の取得に失敗すると、キャッシュを fetched: false で返す", async () => {
    const ok = fakeClient({ detail: detailWithMenu, chatBar });
    const first = await fetchBuddyChatBar(ACCOUNT_ID, ok, BUDDY_MID);
    expect(first.fetched).toBe(true);
    const failing = fakeClient({ detailError: new Error("TalkException") });
    const result = await fetchBuddyChatBar(ACCOUNT_ID, failing, BUDDY_MID);
    expect(result).toEqual({
      showRichMenu: false,
      richMenuId: "richmenu-abc",
      chatBar,
      fetched: false,
    });
  });

  test("V2 の取得に失敗しても richMenuId が同じならキャッシュを返す", async () => {
    const ok = fakeClient({ detail: detailWithMenu, chatBar });
    await fetchBuddyChatBar(ACCOUNT_ID, ok, BUDDY_MID);
    const failing = fakeClient({
      detail: detailWithMenu,
      chatBarError: new Error("TalkException"),
    });
    const result = await fetchBuddyChatBar(ACCOUNT_ID, failing, BUDDY_MID);
    expect(result).toEqual({
      showRichMenu: true,
      richMenuId: "richmenu-abc",
      chatBar,
      fetched: false,
    });
  });

  test("V2 の取得に失敗して richMenuId が変わっていたらキャッシュを返さない", async () => {
    const ok = fakeClient({ detail: detailWithMenu, chatBar });
    await fetchBuddyChatBar(ACCOUNT_ID, ok, BUDDY_MID);
    const changed = fakeClient({
      detail: {
        buddyDetail: { showRichMenu: true, richMenuRevision: 1798089544 },
        personalDetail: { richMenuId: "richmenu-xyz" },
      },
      chatBarError: new Error("TalkException"),
    });
    const result = await fetchBuddyChatBar(ACCOUNT_ID, changed, BUDDY_MID);
    expect(result).toEqual({
      showRichMenu: true,
      richMenuId: "richmenu-xyz",
      chatBar: null,
      fetched: false,
    });
  });

  test("ライブ取得で richMenuId がなくなるとキャッシュが消える", async () => {
    const ok = fakeClient({ detail: detailWithMenu, chatBar });
    await fetchBuddyChatBar(ACCOUNT_ID, ok, BUDDY_MID);
    const gone = fakeClient({
      detail: {
        buddyDetail: { showRichMenu: false, richMenuRevision: 0 },
        personalDetail: { richMenuId: "" },
      },
      chatBar,
    });
    const cleared = await fetchBuddyChatBar(ACCOUNT_ID, gone, BUDDY_MID);
    expect(cleared).toEqual({
      showRichMenu: false,
      richMenuId: null,
      chatBar: null,
      fetched: true,
    });
    // このあと取得に失敗しても、消えたキャッシュは返らない。
    const failing = fakeClient({ detailError: new Error("TalkException") });
    const result = await fetchBuddyChatBar(ACCOUNT_ID, failing, BUDDY_MID);
    expect(result).toEqual({
      showRichMenu: false,
      richMenuId: null,
      chatBar: null,
      fetched: false,
    });
  });

  test("取得の失敗ではキャッシュが上書きされない", async () => {
    const ok = fakeClient({ detail: detailWithMenu, chatBar });
    await fetchBuddyChatBar(ACCOUNT_ID, ok, BUDDY_MID);
    // detail の取得に失敗しても、キャッシュは残る。
    const failing = fakeClient({ detailError: new Error("TalkException") });
    const first = await fetchBuddyChatBar(ACCOUNT_ID, failing, BUDDY_MID);
    expect(first.chatBar).toEqual(chatBar);
    // もう一度失敗しても、同じキャッシュが返る。
    const second = await fetchBuddyChatBar(ACCOUNT_ID, failing, BUDDY_MID);
    expect(second.chatBar).toEqual(chatBar);
    expect(second.fetched).toBe(false);
  });

  test("別のアカウントのキャッシュは返さない", async () => {
    const ok = fakeClient({ detail: detailWithMenu, chatBar });
    await fetchBuddyChatBar(ACCOUNT_ID, ok, BUDDY_MID);
    const failing = fakeClient({ detailError: new Error("TalkException") });
    const result = await fetchBuddyChatBar(OTHER_ACCOUNT_ID, failing, BUDDY_MID);
    expect(result).toEqual({
      showRichMenu: false,
      richMenuId: null,
      chatBar: null,
      fetched: false,
    });
  });

  test("ログアウトでアカウントのキャッシュが消える", async () => {
    const ok = fakeClient({ detail: detailWithMenu, chatBar });
    await fetchBuddyChatBar(ACCOUNT_ID, ok, BUDDY_MID);
    clearRegisteredAccountCaches(ACCOUNT_ID);
    const failing = fakeClient({ detailError: new Error("TalkException") });
    const result = await fetchBuddyChatBar(ACCOUNT_ID, failing, BUDDY_MID);
    expect(result.chatBar).toBeNull();
  });
});
