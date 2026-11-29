/**
 * SKYHAIR COMMERCE CONTROL CENTRE
 * Google Apps Script Suite for 8-Tab Workbook Management
 * Attach to Google Sheet: Extensions > Apps Script
 *
 * Provides custom menu:
 * 👑 SkyHair Commerce
 *   ├── 🔍 Validate Selected Products
 *   ├── 🚀 Publish / Sync Selected Products
 *   ├── 🧩 Sync Variants
 *   ├── 📦 Sync Inventory & Stock
 *   └── 📜 View Sync Audit History
 */

const STORE_API_URL = "https://clickcareer-hair-style.clickspschool.workers.dev/api/admin/sync-sheet";
const ADMIN_TOKEN = "REDACTED_ADMIN_TOKEN"; // Matches Cloudflare Worker secret

function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('👑 SkyHair Commerce')
    .addItem('📥 Load Products from Database', 'loadAllProductsFromDatabase')
    .addSeparator()
    .addItem('🔍 Validate Selected Products', 'validateSelectedProducts')
    .addItem('🚀 Publish / Sync Selected Products', 'syncProductsToCloudflare')
    .addSeparator()
    .addItem('🧩 Sync Variants (02_Variants)', 'syncVariantsToCloudflare')
    .addItem('📦 Sync Inventory (06_Inventory)', 'syncInventoryToCloudflare')
    .addSeparator()
    .addItem('🛠️ Generate Template Tabs', 'setupWorkbookTemplate')
    .addToUi();
}

/**
 * Load all 108 products & variants directly into the sheet with Base Construction filters
 */
function loadAllProductsFromDatabase() {
  const ui = SpreadsheetApp.getUi();
  const res = callStoreApi({ action: "get_products" });

  if (!res || !res.success) {
    ui.alert("Failed to load products: " + (res?.error || "Unknown"));
    return;
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  setupWorkbookTemplate();

  // 1. Fill 01_Products
  const prodSheet = ss.getSheetByName("01_Products");
  prodSheet.clearContents();
  const prodHeaders = ["SKU", "Product Name", "Category", "Base Type", "Base Construction", "Price INR", "Sale Price INR", "Status", "Availability", "Inventory Status", "Version"];
  prodSheet.appendRow(prodHeaders);
  prodSheet.getRange(1, 1, 1, prodHeaders.length).setFontWeight("bold").setBackground("#e5e7eb");

  const pRows = res.products.map(p => [
    p.sku,
    p.name,
    p.category_name,
    p.base_type,
    p.base_construction || p.base_type,
    p.price_inr,
    p.sale_price_inr || "",
    p.publication_status,
    p.availability_status,
    p.inventory_status,
    p.version || 1
  ]);

  if (pRows.length > 0) {
    prodSheet.getRange(2, 1, pRows.length, prodHeaders.length).setValues(pRows);
  }

  // Auto-apply filters
  prodSheet.getDataRange().createFilter();

  // 2. Fill 02_Variants
  const varSheet = ss.getSheetByName("02_Variants");
  varSheet.clearContents();
  const varHeaders = ["Parent SKU", "Variant SKU", "Title", "Size", "Color", "Length", "Density", "Price INR", "Stock Quantity", "Is Available"];
  varSheet.appendRow(varHeaders);
  varSheet.getRange(1, 1, 1, varHeaders.length).setFontWeight("bold").setBackground("#e5e7eb");

  const vRows = res.variants.map(v => [
    v.parent_sku,
    v.variant_sku,
    v.title,
    v.size || "",
    v.color || "",
    v.hair_length || "",
    v.density || "",
    v.price_inr,
    v.stock_quantity,
    v.is_available === 1 ? "Yes" : "No"
  ]);

  if (vRows.length > 0) {
    varSheet.getRange(2, 1, vRows.length, varHeaders.length).setValues(vRows);
  }
  varSheet.getDataRange().createFilter();

  ui.alert(`Loaded ${pRows.length} products and ${vRows.length} variants! Filters applied.`);
}

/**
 * 1. Validate Selected Products
 */
function validateSelectedProducts() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("01_Products") || SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const data = sheet.getDataRange().getValues();

  if (data.length < 2) {
    SpreadsheetApp.getUi().alert("Sheet contains no product rows.");
    return;
  }

  const products = parseProductsFromSheet(data);
  const payload = {
    action: "validate",
    products: products
  };

  const res = callStoreApi(payload);
  if (res && res.success) {
    SpreadsheetApp.getUi().alert("✅ " + res.message);
  } else if (res) {
    let msg = "⚠️ Validation Failed:\n";
    if (res.errors) {
      res.errors.slice(0, 8).forEach(e => {
        msg += `• Row ${e.row} [${e.sku || 'No SKU'}]: ${e.error}\n`;
      });
      if (res.errors.length > 8) msg += `...and ${res.errors.length - 8} more.`;
    } else {
      msg += res.error || "Unknown validation error";
    }
    SpreadsheetApp.getUi().alert(msg);
  }
}

/**
 * 2. Publish / Sync Products
 */
function syncProductsToCloudflare() {
  const ui = SpreadsheetApp.getUi();
  const resp = ui.alert('Confirm Product Sync', 'Are you ready to sync/publish all valid products from this sheet to the live website?', ui.ButtonSet.YES_NO);
  if (resp !== ui.Button.YES) return;

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("01_Products") || SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const data = sheet.getDataRange().getValues();
  const products = parseProductsFromSheet(data);

  const payload = {
    action: "sync_products",
    products: products
  };

  const res = callStoreApi(payload);
  if (res && res.success) {
    ui.alert("🚀 Sync Success!\n" + res.message);
    logSyncAudit("Products Sync", res.synced_count + " products updated", "SUCCESS");
  } else {
    let errMsg = res ? (res.error || res.message || JSON.stringify(res.errors)) : "Network/API error";
    if (res && res.conflicts && res.conflicts.length > 0) {
      errMsg += "\n\n⚠️ Version Conflicts Detected:\n";
      res.conflicts.slice(0, 5).forEach(c => {
        errMsg += `• SKU: ${c.sku} (Your Sheet: v${c.sheetVersion} | Live DB: v${c.dbVersion})\n`;
      });
      errMsg += "\n👉 Click '👑 SkyHair Commerce' > '📥 Load Products from Database' to refresh your sheet with the newest live edits before updating.";
    }
    ui.alert("❌ Sync Result:\n" + errMsg);
    logSyncAudit("Products Sync", errMsg, "CONFLICT/FAILED");
  }
}

/**
 * 3. Sync Variants Tab
 */
function syncVariantsToCloudflare() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("02_Variants");
  if (!sheet) {
    SpreadsheetApp.getUi().alert("Sheet '02_Variants' not found. Please create or run Template Setup.");
    return;
  }

  const data = sheet.getDataRange().getValues();
  if (data.length < 2) {
    SpreadsheetApp.getUi().alert("02_Variants tab has no rows.");
    return;
  }

  const headers = data[0].map(h => String(h).trim().toLowerCase());
  const parentSkuIdx = headers.indexOf('parent_sku');
  const variantSkuIdx = headers.indexOf('variant_sku');
  const sizeIdx = headers.indexOf('size');
  const colorIdx = headers.indexOf('color');
  const priceIdx = headers.indexOf('price_inr');
  const stockIdx = headers.indexOf('stock_quantity');

  const variants = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    const parentSku = parentSkuIdx !== -1 ? row[parentSkuIdx] : '';
    const variantSku = variantSkuIdx !== -1 ? row[variantSkuIdx] : '';
    if (!parentSku || !variantSku) continue;

    variants.push({
      parent_sku: String(parentSku).trim(),
      variant_sku: String(variantSku).trim(),
      size: sizeIdx !== -1 && row[sizeIdx] ? String(row[sizeIdx]).trim() : null,
      color: colorIdx !== -1 && row[colorIdx] ? String(row[colorIdx]).trim() : null,
      price_inr: priceIdx !== -1 && Number(row[priceIdx]) ? Number(row[priceIdx]) : 0,
      stock_quantity: stockIdx !== -1 && Number(row[stockIdx]) ? Number(row[stockIdx]) : 10
    });
  }

  const res = callStoreApi({ action: "sync_variants", variants: variants });
  if (res && res.success) {
    SpreadsheetApp.getUi().alert("✅ " + res.message);
    logSyncAudit("Variants Sync", variants.length + " variants updated", "SUCCESS");
  } else {
    SpreadsheetApp.getUi().alert("❌ Variants Sync Failed: " + (res?.error || "Unknown"));
  }
}

/**
 * 4. Sync Inventory Tab
 */
function syncInventoryToCloudflare() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("06_Inventory");
  if (!sheet) {
    SpreadsheetApp.getUi().alert("Sheet '06_Inventory' not found.");
    return;
  }

  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return;

  const headers = data[0].map(h => String(h).trim().toLowerCase());
  const skuIdx = headers.indexOf('sku');
  const qtyIdx = headers.indexOf('quantity');
  const availIdx = headers.indexOf('availability');

  const invRows = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    const sku = skuIdx !== -1 ? row[skuIdx] : '';
    if (!sku) continue;

    invRows.push({
      sku: String(sku).trim(),
      quantity: qtyIdx !== -1 ? Number(row[qtyIdx]) : 0,
      availability: availIdx !== -1 ? String(row[availIdx]).trim() : 'Available'
    });
  }

  const res = callStoreApi({ action: "sync_inventory", inventory: invRows });
  if (res && res.success) {
    SpreadsheetApp.getUi().alert("✅ " + res.message);
    logSyncAudit("Inventory Sync", invRows.length + " SKUs updated", "SUCCESS");
  } else {
    SpreadsheetApp.getUi().alert("❌ Inventory Sync Failed: " + (res?.error || "Unknown"));
  }
}

/**
 * Helper: Parse Products Sheet rows
 */
function parseProductsFromSheet(data) {
  const headers = data[0].map(h => String(h).trim().toLowerCase().replace(/\s+/g, '_'));
  const idIdx = headers.indexOf('id');
  const skuIdx = headers.indexOf('sku');
  const nameIdx = headers.indexOf('name') !== -1 ? headers.indexOf('name') : headers.indexOf('product_name');
  const priceIdx = headers.indexOf('price_inr') !== -1 ? headers.indexOf('price_inr') : headers.indexOf('price');
  const saleIdx = headers.indexOf('sale_price_inr') !== -1 ? headers.indexOf('sale_price_inr') : headers.indexOf('sale_price');
  const catIdx = headers.indexOf('category');
  const baseIdx = headers.indexOf('base_type');
  const pubIdx = headers.indexOf('publication_status') !== -1 ? headers.indexOf('publication_status') : headers.indexOf('status');
  const availIdx = headers.indexOf('availability_status') !== -1 ? headers.indexOf('availability_status') : headers.indexOf('availability');
  const invIdx = headers.indexOf('inventory_status');
  const verIdx = headers.indexOf('version');

  const products = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    const sku = skuIdx !== -1 && row[skuIdx] ? String(row[skuIdx]).trim() : '';
    const id = idIdx !== -1 && row[idIdx] ? Number(row[idIdx]) : null;
    const name = nameIdx !== -1 && row[nameIdx] ? String(row[nameIdx]).trim() : '';

    if (!sku && !name) continue;

    products.push({
      id: id,
      sku: sku,
      name: name,
      price_inr: priceIdx !== -1 && Number(row[priceIdx]) ? Number(row[priceIdx]) : 0,
      sale_price_inr: saleIdx !== -1 && row[saleIdx] ? Number(row[saleIdx]) : null,
      category: catIdx !== -1 && row[catIdx] ? String(row[catIdx]).trim() : 'Hair Systems',
      base_type: baseIdx !== -1 && row[baseIdx] ? String(row[baseIdx]).trim() : 'Lace',
      publication_status: pubIdx !== -1 && row[pubIdx] ? String(row[pubIdx]).trim() : 'published',
      availability_status: availIdx !== -1 && row[availIdx] ? String(row[availIdx]).trim() : 'available',
      inventory_status: invIdx !== -1 && row[invIdx] ? String(row[invIdx]).trim() : 'in_stock',
      version: verIdx !== -1 && row[verIdx] !== '' ? Number(row[verIdx]) : null
    });
  }
  return products;
}

/**
 * Helper: API Caller
 */
function callStoreApi(payload) {
  const options = {
    method: "post",
    contentType: "application/json",
    headers: {
      "X-Admin-Token": ADMIN_TOKEN,
      "User-Agent": "Mozilla/5.0 (compatible; Google-Apps-Script; +https://script.google.com)"
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  try {
    const response = UrlFetchApp.fetch(STORE_API_URL, options);
    return JSON.parse(response.getContentText());
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

/**
 * Helper: Append to 07_Sync_Log
 */
function logSyncAudit(action, summary, result) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let logSheet = ss.getSheetByName("07_Sync_Log");
  if (!logSheet) {
    logSheet = ss.insertSheet("07_Sync_Log");
    logSheet.appendRow(["Timestamp", "Action", "Summary", "Result"]);
  }
  logSheet.appendRow([new Date().toISOString(), action, summary, result]);
}

/**
 * Setup All 8 Workbook Tabs
 */
function setupWorkbookTemplate() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tabs = [
    { name: "01_Products", headers: ["SKU", "Product Name", "Category", "Base Type", "Price INR", "Sale Price INR", "Status", "Availability", "Inventory Status"] },
    { name: "02_Variants", headers: ["Parent SKU", "Variant SKU", "Title", "Size", "Color", "Price INR", "Stock Quantity", "Is Available"] },
    { name: "03_Categories", headers: ["Category ID", "Slug", "Category Name", "Department", "Display Order"] },
    { name: "04_Attributes", headers: ["Attribute ID", "Name", "Slug", "Data Type", "Applicable Dept", "Filterable"] },
    { name: "05_Images", headers: ["Product SKU", "Image URL", "Alt Text", "Display Order", "Is Primary"] },
    { name: "06_Inventory", headers: ["SKU", "Quantity", "Availability", "Low Stock Threshold"] },
    { name: "07_Sync_Log", headers: ["Timestamp", "Action", "Summary", "Result"] }
  ];

  tabs.forEach(t => {
    let sheet = ss.getSheetByName(t.name);
    if (!sheet) {
      sheet = ss.insertSheet(t.name);
      sheet.appendRow(t.headers);
      sheet.getRange(1, 1, 1, t.headers.length).setFontWeight("bold").setBackground("#f3f4f6");
    }
  });

  SpreadsheetApp.getUi().alert("Template sheets initialized successfully!");
}
