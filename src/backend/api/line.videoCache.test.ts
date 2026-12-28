import { afterAll, afterEach, expect, mock, spyOn, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = await mkdtemp(join(tmpdir(), "vyline-line-video-cache-"));
process.env.VYLINE_DATA_DIR = join(root, "data");
process.env.VYLINE_STORAGE_DIR = join(root, "storage");
process.env.VYLINE_MEDIA_STORAGE_DIR = join(root, "storage", "saved-media");
process.env.VYLINE_MEDIA_INDEX_PATH = join(root, "storage", "media-index.sqlite");

const chatStore = await import("../storage/chatStore.js");
const sqlite = await import("../storage/sqlite.js");
const mediaStorage = await import("../storage/mediaStorage.js");
const lineService = await import("../service/lineService.js");
const { lineRouter } = await import("./lineMediaCompat.js");

const accountId = "legacy-video-cache";
const chatMid = "c-video-cache";

afterEach(() => mock.restore());
afterAll(async () => {
  await chatStore.releaseAccountChatCache(accountId);
  await mediaStorage.clearMediaStorageForAccount(accountId);
  sqlite.closeSqlite();
  await rm(root, { recursive: true, force: true });
});

test("original video request evicts a legacy preview image cached under the media key", async () => {
  const messageId = "m-video-cache";
  await chatStore.upsertMessages(accountId, chatMid, [
    {
      id: messageId,
      chatMid,
      from: "u-peer",
      to: "u-self",
      text: null,
      contentType: "VIDEO",
      createdTime: Date.now(),
      isMyMessage: false,
      contentMetadata: {},
      savedAt: new Date().toISOString(),
    },
  ]);

  // This is the state left by older builds: thumbnail bytes occupy the original key.
  await mediaStorage.writeMediaStorage(
    accountId,
    chatMid,
    messageId,
    new Uint8Array([0xff, 0xd8, 0xff, 0xd9]),
    "image/jpeg",
  );
  expect((await mediaStorage.statMediaStorage(accountId, chatMid, messageId))?.mediaType).toBe(
    "image",
  );

  const fetchMedia = spyOn(lineService, "fetchMessageMedia").mockResolvedValue({
    bytes: new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70]),
    contentType: "video/mp4",
  });

  const response = await lineRouter.request(
    `http://localhost/${accountId}/media/${chatMid}/${messageId}?preview=0`,
  );

  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("video/mp4");
  await response.arrayBuffer();
  expect(fetchMedia).toHaveBeenCalledTimes(1);
  expect(await mediaStorage.statMediaStorage(accountId, chatMid, messageId)).toEqual({
    mediaType: "video",
  });
});

test("preview request keeps the legacy thumbnail until an original video is requested", async () => {
  const messageId = "m-video-preview";
  await chatStore.upsertMessages(accountId, chatMid, [
    {
      id: messageId,
      chatMid,
      from: "u-peer",
      to: "u-self",
      text: null,
      contentType: "VIDEO",
      createdTime: Date.now(),
      isMyMessage: false,
      contentMetadata: {},
      savedAt: new Date().toISOString(),
    },
  ]);
  const thumbnail = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  await mediaStorage.writeMediaStorage(accountId, chatMid, messageId, thumbnail, "image/jpeg");

  const fetchMedia = spyOn(lineService, "fetchMessageMedia");
  const response = await lineRouter.request(
    `http://localhost/${accountId}/media/${chatMid}/${messageId}?preview=1`,
  );

  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("image/jpeg");
  expect(new Uint8Array(await response.arrayBuffer())).toEqual(thumbnail);
  expect(fetchMedia).not.toHaveBeenCalled();
  expect((await mediaStorage.statMediaStorage(accountId, chatMid, messageId))?.mediaType).toBe(
    "image",
  );
});

test("original image request keeps the saved image when it can no longer be fetched", async () => {
  const messageId = "m-image-expired";
  const saved = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  await mediaStorage.writeMediaStorage(accountId, chatMid, messageId, saved, "image/jpeg");
  const fetchMedia = spyOn(lineService, "fetchMessageMedia").mockRejectedValue(
    new Error("OBS download failed: HTTP 404"),
  );

  const response = await lineRouter.request(
    `http://localhost/${accountId}/media/${chatMid}/${messageId}?preview=0`,
  );

  expect(fetchMedia).toHaveBeenCalledTimes(1);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("image/jpeg");
  expect(new Uint8Array(await response.arrayBuffer())).toEqual(saved);
  expect(await mediaStorage.readMediaStorage(accountId, chatMid, messageId)).toEqual({
    buf: saved,
    contentType: "image/jpeg",
  });
});

test("original image request replaces a saved preview with the original", async () => {
  const messageId = "m-image-original";
  const preview = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const original = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  await mediaStorage.writeMediaStorage(accountId, chatMid, messageId, preview, "image/jpeg");
  spyOn(lineService, "fetchMessageMedia").mockResolvedValue({
    bytes: original,
    contentType: "image/png",
  });

  const response = await lineRouter.request(
    `http://localhost/${accountId}/media/${chatMid}/${messageId}?preview=0`,
  );

  expect(new Uint8Array(await response.arrayBuffer())).toEqual(original);
  // メモリではなくディスクから読み、古い JPEG が残っていないことを確かめる
  mediaStorage.releaseMediaStorageCache(accountId);
  expect(await mediaStorage.readMediaStorage(accountId, chatMid, messageId)).toEqual({
    buf: original,
    contentType: "image/png",
  });
});

test("original image request keeps the saved image when the fetched data is not media", async () => {
  const messageId = "m-image-undecrypted";
  const saved = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  // 種類の分からないまま保存されたものも、画像と見分けて取り直しの対象になる
  await mediaStorage.writeMediaStorage(
    accountId,
    chatMid,
    messageId,
    saved,
    "application/octet-stream",
  );
  // 復号に失敗すると、暗号化されたままのデータが画像として返ることがある
  spyOn(lineService, "fetchMessageMedia").mockResolvedValue({
    bytes: new Uint8Array([0x12, 0x34, 0x56, 0x78, 0x9a, 0xbc, 0xde, 0xf0]),
    contentType: "image/jpeg",
  });

  const response = await lineRouter.request(
    `http://localhost/${accountId}/media/${chatMid}/${messageId}?preview=0`,
  );

  expect(response.status).toBe(200);
  expect(new Uint8Array(await response.arrayBuffer())).toEqual(saved);
  mediaStorage.releaseMediaStorageCache(accountId);
  expect(await mediaStorage.readMediaStorage(accountId, chatMid, messageId)).toEqual({
    buf: saved,
    contentType: "image/jpeg",
  });
});
