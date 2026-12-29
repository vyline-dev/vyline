/**
 * chats/chatbar.ts — 公式アカウントのチャットバー（リッチメニュー）取得。
 *
 * 手順: getBuddyDetailWithPersonal で richMenuId / richMenuRevision を取り、
 * getBuddyChatBarV2 で BuddyChatBar を取る（2段呼び）。
 * 取得失敗時はベストエフォートで chatBar: null を返し、
 * 呼び出し元（公式トークの表示）を壊さない。
 *
 * ライブ取得が失敗したときは、以前に取得できたチャットバーを
 * LINE アカウントと buddyMid の組ごとに覚えておき、それを返す。取得に成功したときだけ
 * キャッシュを更新する。キャッシュを返すときは fetched: false にし、
 * ライブ取得の成功と見せかけない。
 */

import type * as LINETypes from "@vyline-dev/protocol/line-types";
import { TtlCache } from "../cache.js";
import { log, withTimeout } from "../runtime.js";
import type { LineClient } from "./types.js";

const CHATBAR_RPC_TIMEOUT_MS = 8_000;

export interface BuddyChatBarResult {
  /** 公式アカウントがリッチメニューを表示する設定か */
  showRichMenu: boolean;
  /** getBuddyDetailWithPersonal から取れた richMenuId（無ければ null） */
  richMenuId: string | null;
  /** BuddyChatBar（取得できなければ null）。1 件に入るのは rich・web・widgetList のどれか 1 つ */
  chatBar: { barItems: Partial<LINETypes.BuddyChatBar["barItems"][number]>[] } | null;
  /**
   * ライブ取得に成功したかどうか。
   * false のときはライブ取得に失敗し、chatBar は以前に取得できた
   * キャッシュ（あれば）を返す。false かつ chatBar が null のときは、
   * 取得に失敗しキャッシュもない。
   */
  fetched: boolean;
}

/** 最後に取得できたチャットバー。ライブ取得の失敗時の代替。 */
type CachedChatBar = {
  richMenuId: string;
  chatBar: BuddyChatBarResult["chatBar"];
};

/**
 * チャットバーのキャッシュ。リッチメニューは利用者ごとに違うことがあるため、
 * キーは `${accountId}:${buddyMid}` にする。ログアウトとサーバーの再起動で消える。
 */
const chatBarCache = new TtlCache<CachedChatBar>({ ttlMs: null, maxSize: 256 });

/**
 * 公式アカウントのチャットバーを取得する。RPC 失敗時は例外を投げず
 * chatBar: null を返す（ベストエフォート）。未ログインのときだけ
 * requireClient 由来の NotLoggedInError が呼び出し元へ伝わる。
 */
export async function fetchBuddyChatBar(
  accountId: string,
  client: LineClient,
  buddyMid: string,
): Promise<BuddyChatBarResult> {
  const cacheKey = `${accountId}:${buddyMid}`;
  // ライブ取得が失敗したときの返り値。キャッシュがあればそれを返し、
  // なければ chatBar は null。どちらも fetched: false にする。
  const failed = (): BuddyChatBarResult => {
    const cached = chatBarCache.get(cacheKey);
    return {
      showRichMenu: false,
      richMenuId: cached?.richMenuId ?? null,
      chatBar: cached?.chatBar ?? null,
      fetched: false,
    };
  };
  let detail: LINETypes.getBuddyDetailWithPersonal_result["success"];
  try {
    detail = await withTimeout(
      client.base.buddy.getBuddyDetailWithPersonal({
        buddyMid,
        attributeSet: ["RICH_MENU_ID"],
      }),
      CHATBAR_RPC_TIMEOUT_MS,
      "getBuddyDetailWithPersonal",
    );
  } catch (err) {
    log.warn(
      { buddyMid, err },
      "getBuddyDetailWithPersonal failed, returning cached chat bar if any",
    );
    return failed();
  }
  const showRichMenu = detail.buddyDetail?.showRichMenu ?? false;
  const richMenuId = detail.personalDetail?.richMenuId || null;
  const richMenuRevision = detail.buddyDetail?.richMenuRevision ?? 0;
  // セカンダリからは showRichMenu が常に false で返るため、V2 を呼ぶかは
  // richMenuId の有無だけで判断する（live 確認 2026-12-26：公式アカウント
  // 58件全てで showRichMenu=false だった）。
  if (!richMenuId) {
    // メニューがないことが確定したので、古いキャッシュを消す。
    chatBarCache.delete(cacheKey);
    return { showRichMenu, richMenuId, chatBar: null, fetched: true };
  }
  try {
    const chatBar = await withTimeout(
      client.base.buddy.getBuddyChatBarV2({
        request: { buddyMid, chatBarRevision: richMenuRevision, richMenuId },
      }),
      CHATBAR_RPC_TIMEOUT_MS,
      "getBuddyChatBarV2",
    );
    // 取得に成功したときだけキャッシュを更新する。
    chatBarCache.set(cacheKey, { richMenuId, chatBar });
    return { showRichMenu, richMenuId, chatBar, fetched: true };
  } catch (err) {
    log.warn({ buddyMid, err }, "getBuddyChatBarV2 failed, returning cached chat bar if any");
    const cached = chatBarCache.get(cacheKey);
    // キャッシュが別の richMenuId のものなら、メニューが変わっているので返さない。
    if (cached && cached.richMenuId === richMenuId) {
      return { showRichMenu, richMenuId, chatBar: cached.chatBar, fetched: false };
    }
    return { showRichMenu, richMenuId, chatBar: null, fetched: false };
  }
}
