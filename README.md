# UidUid 靜態預覽版（由 VPS 線上站復刻）

這是目前 VPS 上 Laravel 點卡商店的**純前端靜態版本**，用來評估免費靜態託管（GitHub Pages / Cloudflare Pages / Netlify）的效果。不含 PHP、資料庫與後台。

## 本地預覽

- 直接雙擊 `index.html` 即可在瀏覽器打開；商品資料已內聯在 `js/data.js`，不需要聯網讀取資料。
- 若瀏覽器對本地檔案有限制，可在本目錄起一個靜態伺服器，例如：
  - PHP：`php -S 127.0.0.1:8099`
  - Node：`npx serve .`

## 目錄結構

```
index.html        外殼（頂欄、側欄、頁尾、底部導航）
js/app.js         hash 路由、頁面渲染、購物車(localStorage)、結算跳 WhatsApp
js/data.js        內聯資料快照（商品/檔位/分類/公告/平台/設定）
site.json         同一份資料的 JSON 版本（備份與日後重新整理用）
css/site.css      樣式（沿用線上站）
assets/           商品圖、平台圖、橫幅、付款圖、logo、favicon、OG 圖
storage/          後台上傳的商品圖、Logo、微信 QR
robots.txt
```

## 與線上動態站的差異

- 沒有圖形後台、資料庫、會員登入；改價／改圖要編輯 `js/data.js`（或 `site.json` 後重新產生 `data.js`）。
- 購物車存在瀏覽器 localStorage，不會同步到伺服器；結算勾選滿 18 歲後跳 WhatsApp 下單，WeChat 號一鍵複製。
- 商品名稱、面額、價格、文案、圖片都是**匯出當下**的資料快照；線上後台之後的更動不會自動同步到這份靜態版。
- 詳情頁／公告頁的動態結構化數據(JSON-LD)僅保留基礎 Organization / WebSite，其餘為靜態頁面。

## 部署到 GitHub Pages

1. 把本目錄內容放進倉庫根目錄（或 `docs/`）。
2. 倉庫 Settings → Pages → 選擇對應分支與目錄，儲存。
3. 所有連結與圖片皆為相對路徑，子目錄部署（`user.github.io/repo/`）也無需改 base。
4. `sitemap.xml` 已依 `js/data.js` 產生（首頁／列表／分類／商品／公告／固定頁），`robots.txt` 已宣告 Sitemap 網址。

## 重新整理資料（備份來源）

線上資料庫仍是唯一權威。日後要更新這份靜態版，重新從 VPS 匯出 `site.json`，再產生 `js/data.js` 覆蓋即可。
