# Stage-on Tour 靜態保存版

網站：https://syubbb.github.io/QQQ/

ZIP：https://syubbb.github.io/QQQ/downloads/stage-on-package.zip

保存來源：https://stage-on.kr/ 。取得日期：2026-12-10（台灣時間）。此儲存庫不是原站的官方版本；原作者署名及素材保留。原站素材權利不因保存而變更，這裡不另行授予素材使用授權。

此版本保存原站發布的前端程式、字型、語系、圖片及 11 個自帶材質的 GLB 模型。已修正 `/QQQ/` 子路徑、分享網址與聯絡郵件連結，移除原站 Cloudflare 流量統計，改為單人模式，不會連入原站多人伺服器；線上愛心投票亦停用。

演出資料為 2026-12-10 快照，不會自動更新。原程式採當日資料驗證，日期過後可能顯示資料暫不可用，請由官方售票連結查詢。票務連結仍通往外部官方網站。

**3D 功能尚未實測。** 雲端瀏覽器停用 WebGL，原站與保存版均無法在該環境驗證 3D 走動、選位、角色、拍照及手機觸控。使用者已同意在此限制下打包部署；不可將靜態檔案檢查通過視為完整互動驗證通過。

已閱讀 morluto/rea README 及 CLI 說明；本次以保存公開發布檔案的方式打包，沒有宣稱經過 REA 動態逆向分析。

本機啟動：`npm run dev`，再開啟 `http://localhost:4173/QQQ/`。也可使用一般靜態伺服器，須透過 HTTP(S) 開啟，不能直接以 file:// 開啟。

檢查：`python3 scripts/check.py`。產生 ZIP：`python3 scripts/package.py`。

`mirror-manifest.json` 記錄來源及保存版 SHA-256。`scripts/hydrate.py` 僅在檔案缺失時從來源恢復固定雜湊的版本；來源改變時會失敗，不會悄悄替換為另一版。所有素材完成首次保存後會提交到本儲存庫，之後不依賴原站讀取素材。

原先的「星河藝術廳」版本保留於 Git 歷史提交 `47847655149cf8b8fdd96a2acbef0ee3aff067ea`，可還原。
