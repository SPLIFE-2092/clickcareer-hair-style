/**
 * Google Apps Script for Shamim Hair Wig Expert
 * Attach this to your Google Sheet (Extensions > Apps Script)
 * Adds a custom menu item: "Hair Studio Admin" > "Sync to Store"
 */

function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('👑 Hair Studio Admin')
    .addItem('⚡ Sync to Store', 'syncProductsToCloudflare')
    .addToUi();
}

function syncProductsToCloudflare() {
  const STORE_API_URL = "https://shamimhair.com/api/admin/sync-sheet";
  const ADMIN_TOKEN = "REDACTED_ADMIN_TOKEN"; // Set in Cloudflare wrangler vars

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const data = sheet.getDataRange().getValues();

  if (data.length < 2) {
    SpreadsheetApp.getUi().alert("Sheet is empty or has no product rows.");
    return;
  }

  const headers = data[0].map(h => String(h).trim().toLowerCase());
  const idIdx = headers.indexOf('id');
  const nameIdx = headers.indexOf('name');
  const priceIdx = headers.indexOf('price_inr');
  const saleIdx = headers.indexOf('sale_price_inr');
  const stockIdx = headers.indexOf('in_stock');
  const catIdx = headers.indexOf('category');
  const baseIdx = headers.indexOf('base_type');

  if (idIdx === -1 || nameIdx === -1 || priceIdx === -1) {
    SpreadsheetApp.getUi().alert("Required columns missing! Make sure 'id', 'name', and 'price_inr' exist in Row 1.");
    return;
  }

  const products = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    const id = row[idIdx];
    if (!id) continue;

    products.push({
      id: Number(id),
      name: String(row[nameIdx]),
      price_inr: Number(row[priceIdx]),
      sale_price_inr: saleIdx !== -1 && row[saleIdx] ? Number(row[saleIdx]) : null,
      in_stock: stockIdx !== -1 ? (String(row[stockIdx]).toLowerCase() === 'true' || row[stockIdx] === 1 || String(row[stockIdx]).toLowerCase() === 'on') : true,
      category: catIdx !== -1 && row[catIdx] ? String(row[catIdx]) : 'Hair Systems',
      base_type: baseIdx !== -1 && row[baseIdx] ? String(row[baseIdx]) : 'Lace'
    });
  }

  const options = {
    method: "post",
    contentType: "application/json",
    headers: {
      "X-Admin-Token": ADMIN_TOKEN
    },
    payload: JSON.stringify({ products: products }),
    muteHttpExceptions: true
  };

  try {
    const response = UrlFetchApp.fetch(STORE_API_URL, options);
    const code = response.getResponseCode();
    const result = JSON.parse(response.getContentText());

    if (code === 200 && result.success) {
      SpreadsheetApp.getUi().alert("Success! " + result.message);
    } else {
      SpreadsheetApp.getUi().alert("Sync Failed (" + code + "): " + (result.error || response.getContentText()));
    }
  } catch (err) {
    SpreadsheetApp.getUi().alert("Error: " + err.toString());
  }
}
