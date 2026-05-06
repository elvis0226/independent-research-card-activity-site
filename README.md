# 獨立研究卡牌活動器

這是一個給教師使用的靜態活動網站，可設定獨立研究卡牌群集、選擇階段問題、加入自訂問題、調整出題順序，並在課堂上進行大卡牌抽卡活動。

## 主要功能

- 設定卡牌群集名稱。
- 依研究階段選擇既有問題卡。
- 每個階段最多新增 5 張自訂問題卡。
- 調整出題順序，不必依照原本卡牌編號。
- 出牌模式包含按順序、隨機可重複、隨機不重複。
- 匯出 JSON 設定檔，方便下次載入。
- 活動頁顯示大卡牌、主編號、階段編號、目前進度與出題歷史。

## 檔案結構

```text
card-activity-site/
  index.html
  app.js
  styles.css
  assets/
    cards-data.js
    cards/
      100 張卡牌圖片
```

`assets/cards-data.js` 是卡牌題目資料，`assets/cards/` 內含網站使用的卡牌圖片。網站已改成只讀取本資料夾內的資源，因此可以獨立部署。

## 本機預覽

在本資料夾執行：

```powershell
python -m http.server 8787
```

然後開啟：

```text
http://localhost:8787/
```

也可以從上一層工作區執行伺服器，並開啟：

```text
http://localhost:8787/card-activity-site/
```

## Git 使用方式

第一次建立版本：

```powershell
git init
git add .
git commit -m "Initial independent research card activity site"
```

查看目前狀態：

```powershell
git status
```

後續修改後建立新版本：

```powershell
git add .
git commit -m "Describe the change"
```

## 部署到 GitHub Pages

1. 在 GitHub 建立一個新的 repository。
2. 將本機 repo 連到遠端：

```powershell
git remote add origin https://github.com/<your-account>/<your-repo>.git
git branch -M main
git push -u origin main
```

3. 到 GitHub repository 的 `Settings` -> `Pages`。
4. Source 選擇 `Deploy from a branch`。
5. Branch 選擇 `main`，資料夾選擇 `/root`。
6. 儲存後等待 GitHub Pages 產生網址。

## 使用提醒

JSON 檔只保存教師設定，例如選取卡牌、自訂問題、出題順序與出牌模式；卡牌圖片與題庫資料仍由網站本身的 `assets/` 提供。
