// Detection Firefox or Chromium-based browser
if (typeof browser === "undefined") {
  var browser = chrome;
}

function openInNewTab(title, lines) {
  const newWin = window.open("", "_blank");
  const content = lines.join("\n").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>${title}</title>
      <style>
        body {
          background: #f0f0f0;
          font-family: monospace;
          margin: 0;
          padding: 10px;
        }
        pre {
          white-space: pre-wrap;
          word-break: break-word;
        }
      </style>
    </head>
    <body>
      <pre>${content}</pre>
    </body>
    </html>
  `;

  newWin.document.write(html);
  newWin.document.close();
}

function send(action) {
  browser.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    browser.tabs.sendMessage(tabs[0].id, { action: action }, function (response) {
      if (response && response.result) {
        openInNewTab(action, response.result);
      } else {
        openInNewTab(action, ["No data or script error."]);
      }
    });
  });
}

// Path Enumeration
document.getElementById("get-paths").addEventListener("click", () => send("get_paths"));
document.getElementById("get-nextjs-pages").addEventListener("click", () => send("get_nextjs_pages"));
document.getElementById("get-paths-wayback").addEventListener("click", () => send("get_wayback_paths"));
document.getElementById("get-deep-scan").addEventListener("click", () => send("get_deep_scan"));

// Resource Enumeration
document.getElementById("get-external-links").addEventListener("click", () => send("get_external_links"));
document.getElementById("get-api-endpoints").addEventListener("click", () => send("get_api_endpoints"));
document.getElementById("get-all-params").addEventListener("click", () => send("get_all_params"));
document.getElementById("get-event-listeners").addEventListener("click", () => send("get_event_listeners"));

document.getElementById("get-build-files").addEventListener("click", () => send("get_build_files"));
document.getElementById("get-backup-files").addEventListener("click", () => send("get_backup_files"));
// File Discovery

// Technology Detection
document.getElementById("detect-now").addEventListener("click", () => {
  browser.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    browser.tabs.sendMessage(tabs[0].id, { action: "detect_technologies", showAlert: true }, function (response) {
      if (response && response.result) {
        openInNewTab("Technology Detection", response.result);
      } else {
        openInNewTab("Technology Detection", ["No technologies detected on this page."]);
      }
    });
  });
});

// Load saved toggle state
browser.storage.local.get(["autoDetectEnabled"], function(result) {
  const toggle = document.getElementById("auto-detect-toggle");
  // Si aucune valeur n'est définie, on utilise false par défaut
  // Mais on garde la valeur sauvegardée si elle existe (true ou false)
  if (result.autoDetectEnabled !== undefined) {
    toggle.checked = result.autoDetectEnabled;
  } else {
    toggle.checked = false;
  }
  
  // Update status message
  const statusDiv = document.getElementById("detection-status");
  if (toggle.checked) {
    statusDiv.textContent = "✓ Auto-detection active";
    statusDiv.style.color = "#4CAF50";
  }
});

// Save toggle state and trigger detection when changed
document.getElementById("auto-detect-toggle").addEventListener("change", function() {
  const enabled = this.checked;
  browser.storage.local.set({ autoDetectEnabled: enabled }, function() {
    const statusDiv = document.getElementById("detection-status");
    if (enabled) {
      statusDiv.textContent = "✓ Auto-detection enabled on all pages";
      statusDiv.style.color = "#4CAF50";
      
      // Run detection immediately on current page with alert
      browser.tabs.query({ active: true, currentWindow: true }, function (tabs) {
        browser.tabs.sendMessage(tabs[0].id, { action: "detect_technologies", showAlert: true }, function (response) {
          // Detection done
        });
      });
    } else {
      statusDiv.textContent = "Auto-detection disabled";
      statusDiv.style.color = "#999";
    }
    
    setTimeout(() => {
      if (enabled) {
        statusDiv.textContent = "✓ Auto-detection active";
        statusDiv.style.color = "#4CAF50";
      } else {
        statusDiv.textContent = "";
      }
    }, 3000);
  });
});


