// Detection Firefox or Chromium-based browser
if (typeof browser === "undefined") {
  var browser = chrome;
}

// Technology detection patterns
const TECH_PATTERNS = {
  "Jira": {
    paths: ["/aura", "/jira", "/rest/api/2/"],
    description: "Atlassian Jira"
  },
  "Spring Boot": {
    paths: ["/actuator", "/actuator/health", "/actuator/info", "/actuator/metrics"],
    description: "Spring Boot Framework"
  },
  "Symfony": {
    paths: ["/_profiler", "/_wdt", "/bundles/", "/app_dev.php"],
    description: "Symfony PHP Framework"
  },
  "Laravel": {
    paths: ["/laravel", "/telescope", "/horizon", "/nova"],
    description: "Laravel PHP Framework"
  },
  "Django": {
    paths: ["/static/admin/", "/__debug__/"],
    description: "Django Python Framework"
  },
  "WordPress": {
    paths: ["/wp-admin", "/wp-login.php", "/wp-content", "/wp-includes"],
    description: "WordPress CMS"
  },
  "Drupal": {
    paths: ["/admin/config", "/core/", "/modules/", "/sites/default"],
    description: "Drupal CMS"
  },
  "Jenkins": {
    paths: ["/jenkins", "/job/", "/view/", "/asynchPeople/"],
    description: "Jenkins CI/CD"
  },
  "Grafana": {
    paths: ["/api/dashboards", "/api/datasources", "/public/build/"],
    description: "Grafana Monitoring"
  },
  "Kibana": {
    paths: ["/api/status", "/app/kibana", "/bundles/"],
    description: "Kibana (Elastic Stack)"
  },
  "Swagger/OpenAPI": {
    paths: ["/swagger-ui", "/api-docs", "/swagger.json", "/openapi.json"],
    description: "API Documentation"
  },
  "phpMyAdmin": {
    paths: ["/phpmyadmin", "/pma/", "/sql.php"],
    description: "phpMyAdmin"
  },
  "Apache Tomcat": {
    paths: ["/manager/html", "/host-manager/", "/docs/"],
    description: "Apache Tomcat"
  },
  "GitLab": {
    paths: ["/api/v4/", "/explore", "/admin/application_settings"],
    description: "GitLab"
  },
  "Confluence": {
    paths: ["/confluence", "/wiki/", "/rest/api/content"],
    description: "Atlassian Confluence"
  }
};

// Function to check if paths exist
async function detectTechnologies() {
  const detected = [];
  const origin = location.origin;
  
  // Vérification via DOM et chemins visibles
  const visiblePaths = new Set();
  document.querySelectorAll("a[href], script[src], link[href], img[src]").forEach(el => {
    try {
      const url = new URL(el.href || el.src, location.origin);
      if (url.origin === origin) {
        visiblePaths.add(url.pathname);
      }
    } catch (e) {}
  });
  
  // Aussi vérifier dans le contenu des scripts
  document.querySelectorAll("script").forEach(script => {
    const text = script.innerText || "";
    const pathMatches = text.match(/["'](\/[a-zA-Z0-9_\-\/]+)["']/g);
    if (pathMatches) {
      pathMatches.forEach(match => {
        const cleanPath = match.replace(/["']/g, '');
        visiblePaths.add(cleanPath);
      });
    }
  });
  
  // Check visible paths against patterns
  for (const [techName, techData] of Object.entries(TECH_PATTERNS)) {
    let foundMatch = false;
    for (const pattern of techData.paths) {
      for (const visiblePath of visiblePaths) {
        // Vérifier si le chemin visible contient le pattern
        if (visiblePath.includes(pattern) || visiblePath.startsWith(pattern)) {
          detected.push({
            tech: techName,
            path: pattern,
            description: techData.description,
            foundIn: visiblePath
          });
          foundMatch = true;
          break;
        }
      }
      if (foundMatch) break;
    }
  }
  
  return detected;
}

browser.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // TECHNOLOGY DETECTION
  if (request.action === "detect_technologies") {
    detectTechnologies().then(detected => {
      if (detected.length > 0) {
        const result = detected.map(d => {
          if (d.foundIn) {
            return `✓ ${d.tech} (${d.description}) - Found: ${d.path} in ${d.foundIn}`;
          } else {
            return `✓ ${d.tech} (${d.description}) - Detected path: ${d.path}`;
          }
        });
        
        // Emit alert for detected technologies - SEULEMENT si demandé avec showAlert
        if (request.showAlert) {
          const techList = detected.map(d => {
            if (d.foundIn) {
              return `• ${d.tech} (${d.description})\n  └─ Found: ${d.path} in ${d.foundIn}`;
            } else {
              return `• ${d.tech} (${d.description})\n  └─ Detected path: ${d.path}`;
            }
          }).join("\n\n");
          alert(`🔍 Technologies Detected!\n\n${techList}`);
        }
        
        sendResponse({ result: result, detected: detected.length });
      } else {
        sendResponse({ result: ["No known technologies detected on this page."] });
      }
    }).catch(e => {
      sendResponse({ result: ["Detection error: " + e.message] });
    });
    return true;
  }

  // NEXT.JS: Extract __BUILD_MANIFEST.sortedPages
  if (request.action === "get_nextjs_pages") {
    try {
      if (window.__BUILD_MANIFEST?.sortedPages) {
        sendResponse({ result: window.__BUILD_MANIFEST.sortedPages });
      } else {
        sendResponse({ result: ["__BUILD_MANIFEST.sortedPages not found."] });
      }
    } catch (e) {
      sendResponse({ result: ["Error: " + e.message] });
    }
    return true;
  }

  // ALL PATHS from DOM + inline scripts
  if (request.action === "get_paths") {
    const allPaths = new Set();
    document.querySelectorAll("a[href^='/']").forEach(a => {
      try {
        allPaths.add(new URL(a.href).pathname);
      } catch (e) {}
    });
    document.querySelectorAll("script:not([src])").forEach(script => {
      const matches = script.innerText.match(/\/[a-zA-Z0-9_\-/]+/g);
      if (matches) matches.forEach(m => allPaths.add(m));
    });
    sendResponse({ result: [...allPaths].sort() });
    return true;
  }

  // WAYBACK PATHS ONLY
  if (request.action === "get_wayback_paths") {
    const allPaths = new Set();
    const domain = location.hostname;
    const waybackURL = `https://web.archive.org/cdx/search/cdx?url=${domain}/*&output=json&fl=original&collapse=urlkey`;

    fetch(waybackURL)
      .then(res => res.json())
      .then(json => {
        json.slice(1).forEach(entry => {
          try {
            const path = new URL(entry[0]).pathname;
            allPaths.add(path);
          } catch (e) {}
        });
        sendResponse({ result: [...allPaths].sort() });
      })
      .catch(error => {
        sendResponse({ result: ["Wayback Machine error: " + error.message] });
      });

    return true;
  }

  // 1. EXTRACT ALL EXTERNAL LINKS
  if (request.action === "get_external_links") {
    const externalDomains = new Set();
    const currentDomain = location.hostname;

    document.querySelectorAll("a[href], link[href], script[src], img[src], iframe[src]").forEach(el => {
      try {
        const url = new URL(el.href || el.src, location.origin);
        if (url.hostname !== currentDomain && url.hostname) {
          externalDomains.add(url.hostname);
        }
      } catch (e) {}
    });

    const result = [...externalDomains].sort();
    sendResponse({ result: result.length > 0 ? result : ["No external links found"] });
    return true;
  }

  // 2. FIND API ENDPOINTS
  if (request.action === "get_api_endpoints") {
    const endpoints = new Set();
    const origin = location.origin;
    
    // Intercept existing fetch/XHR patterns in code
    document.querySelectorAll("script").forEach(script => {
      const text = script.innerText || "";
      
      // Match common API patterns
      const apiPatterns = [
        /fetch\s*\(\s*["`']([^"`']+)["`']/g,
        /axios\.[a-z]+\s*\(\s*["`']([^"`']+)["`']/g,
        /\$\.ajax\s*\(\s*{[^}]*url\s*:\s*["`']([^"`']+)["`']/g,
        /XMLHttpRequest[^;]+\.open\s*\(\s*["`']([A-Z]+)["`']\s*,\s*["`']([^"`']+)["`']/g,
        /api[\/\.]([a-zA-Z0-9_\-\/\.]+)/g,
        /\/v\d+\/([a-zA-Z0-9_\-\/]+)/g
      ];

      apiPatterns.forEach(pattern => {
        let match;
        while ((match = pattern.exec(text)) !== null) {
          let endpoint = match[1] || match[2] || match[0];
          if (endpoint && endpoint.length > 3 && endpoint.length < 200) {
            // Construct full URL if it's a relative path
            try {
              if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
                endpoints.add(endpoint);
              } else if (endpoint.startsWith('/')) {
                endpoints.add(origin + endpoint);
              } else if (!endpoint.includes('://')) {
                // Relative path without leading slash
                endpoints.add(origin + '/' + endpoint);
              } else {
                endpoints.add(endpoint);
              }
            } catch (e) {
              endpoints.add(endpoint);
            }
          }
        }
      });
    });

    const result = [...endpoints].sort();
    sendResponse({ result: result.length > 0 ? result : ["No API endpoints detected"] });
    return true;
  }

  // 3. LIST ALL QUERY PARAMETERS
  if (request.action === "get_all_params") {
    try {
      const params = new Set();
      
      // From current URL
      const urlParams = new URLSearchParams(location.search);
      urlParams.forEach((value, key) => params.add(key));

      // From all links
      document.querySelectorAll("a[href]").forEach(a => {
        try {
          const url = new URL(a.href, location.origin);
          url.searchParams.forEach((value, key) => params.add(key));
        } catch (e) {}
      });

      // From JavaScript
      document.querySelectorAll("script").forEach(script => {
        try {
          const text = script.innerText || script.textContent || "";
          const matches = text.match(/[?&]([a-zA-Z0-9_]+)=/g);
          if (matches) {
            matches.forEach(m => {
              const param = m.replace(/[?&=]/g, "");
              if (param) params.add(param);
            });
          }
        } catch (e) {}
      });

      const result = [...params].sort();
      sendResponse({ result: result.length > 0 ? result : ["No query parameters found"] });
    } catch (error) {
      sendResponse({ result: ["Error: " + error.message] });
    }
    return true;
  }

  // 7. DETECT BUILD FILES
  if (request.action === "get_build_files") {
    try {
      const buildFiles = new Set();
      const buildPatterns = [
        /\.map$/,
        /webpack/i,
        /bundle\./i,
        /chunk\./i,
        /vendor\./i,
        /manifest\.json/i,
        /package\.json/i,
        /composer\.json/i,
        /\.min\.(js|css)/,
        /app\..*\.js/,
        /main\..*\.js/,
        /runtime\..*\.js/
      ];

      // Check all scripts, links, and inline references
      document.querySelectorAll("script[src], link[href]").forEach(el => {
        try {
          const url = el.src || el.href;
          buildPatterns.forEach(pattern => {
            if (pattern.test(url)) {
              buildFiles.add(url);
            }
          });
        } catch (e) {}
      });

      // Check in JavaScript code
      document.querySelectorAll("script:not([src])").forEach(script => {
        try {
          const text = script.innerText || script.textContent || "";
          buildPatterns.forEach(pattern => {
            const matches = text.match(new RegExp(`['"\`]([^'"\`]*${pattern.source}[^'"\`]*)['"\`]`, 'gi'));
            if (matches) {
              matches.forEach(m => buildFiles.add(m.replace(/['"\`]/g, "")));
            }
          });
        } catch (e) {}
      });

      const result = [...buildFiles].sort();
      sendResponse({ result: result.length > 0 ? result : ["No build files detected"] });
    } catch (error) {
      sendResponse({ result: ["Error: " + error.message] });
    }
    return true;
  }

  // 8. FIND BACKUP/OLD FILES
  if (request.action === "get_backup_files") {
    (async () => {
      try {
        const suspiciousFiles = new Set();
        const foundFiles = [];
        const backupPatterns = [
          /\.bak$/i,
          /\.old$/i,
          /\.backup$/i,
          /\.swp$/i,
          /\.save$/i,
          /~$/,
          /\.tmp$/i,
          /\.temp$/i,
          /\.orig$/i,
          /\.copy$/i,
          /_old\./i,
          /_backup\./i,
          /\.dist$/i
        ];

        // Scan all resources in page
        document.querySelectorAll("script[src], link[href], a[href], img[src]").forEach(el => {
          try {
            const url = el.src || el.href;
            backupPatterns.forEach(pattern => {
              if (pattern.test(url)) {
                suspiciousFiles.add(url);
              }
            });
          } catch (e) {}
        });

        // Check in code
        document.querySelectorAll("script:not([src])").forEach(script => {
          try {
            const text = script.innerText || script.textContent || "";
            backupPatterns.forEach(pattern => {
              const matches = text.match(new RegExp(`['"\`]([^'"\`]*${pattern.source})['"\`]`, 'gi'));
              if (matches) {
                matches.forEach(m => suspiciousFiles.add(m.replace(/['"\`]/g, "")));
              }
            });
          } catch (e) {}
        });

        // Bruteforce common backup paths
        const origin = location.origin;
        const pathname = location.pathname;
        const currentFile = pathname.split('/').pop() || 'index.html';
        const currentDir = pathname.substring(0, pathname.lastIndexOf('/')) || '';
        
        const backupPaths = [
          // Git/Version control
          '/.git/config',
          '/.git/HEAD',
          '/.git/index',
          '/.gitignore',
          '/.svn/entries',
          '/.svn/wc.db',
          '/.hg/store',
          // Environment files
          '/.env',
          '/.env.local',
          '/.env.development',
          '/.env.production',
          '/.env.staging',
          '/.env.backup',
          '/.env.old',
          '/.env.save',
          '/.env.bak',
          // Database dumps
          '/backup.sql',
          '/database.sql',
          '/db.sql',
          '/dump.sql',
          '/mysql.sql',
          '/db_backup.sql',
          '/backup.zip',
          '/backup.tar.gz',
          '/backup.tar',
          '/site-backup.zip',
          '/www.zip',
          '/web.zip',
          // Config backups
          '/config.php.bak',
          '/config.php.old',
          '/config.php~',
          '/config.php.save',
          '/config.inc.php.bak',
          '/configuration.php.bak',
          '/settings.php.bak',
          '/wp-config.php.bak',
          '/wp-config.php.old',
          '/wp-config.php~',
          '/web.config.bak',
          '/web.config.old',
          '/.htaccess.bak',
          '/.htaccess.old',
          '/.htaccess~',
          // Common CMS/Framework configs
          '/config.yml.bak',
          '/config.yaml.bak',
          '/app.yml.bak',
          '/parameters.yml.bak',
          '/settings.py.bak',
          '/local_settings.py',
          // SSH and keys
          '/.ssh/id_rsa',
          '/.ssh/id_dsa',
          '/.ssh/authorized_keys',
          '/id_rsa',
          '/id_dsa',
          '/privatekey.pem',
          '/server.key',
          // Common files with backup extensions
          `${currentDir}/${currentFile}.bak`,
          `${currentDir}/${currentFile}.old`,
          `${currentDir}/${currentFile}.backup`,
          `${currentDir}/${currentFile}~`,
          `${currentDir}/${currentFile}.save`,
          `${currentDir}/${currentFile}.orig`,
          `${currentDir}/${currentFile}.copy`,
          // Index backups
          '/index.html.bak',
          '/index.html.old',
          '/index.php.bak',
          '/index.php.old',
          // Editor temp files
          `${currentDir}/.${currentFile}.swp`,
          `${currentDir}/${currentFile}.save`,
          `${currentDir}/${currentFile}.tmp`,
          '/.vscode/settings.json',
          '/.idea/workspace.xml',
          // Package files
          '/package.json',
          '/composer.json',
          '/package-lock.json',
          '/composer.lock',
          '/yarn.lock',
          '/Gemfile.lock',
          '/Pipfile.lock',
          // Log files
          '/error.log',
          '/access.log',
          '/debug.log',
          '/application.log',
          '/php_errors.log',
          // Common sensitive files
          '/README.md',
          '/readme.txt',
          '/TODO.txt',
          '/CHANGELOG.txt',
          '/changelog.txt',
          '/.DS_Store',
          '/Thumbs.db',
          // Admin and test files
          '/admin.php.bak',
          '/login.php.bak',
          '/test.php',
          '/test.html',
          '/phpinfo.php',
          '/info.php',
          '/admin_backup.php',
          '/db_backup.php',
          // SQL files
          '/database.sql',
          '/db.sql.gz',
          '/backup.sql.gz',
          '/mysql_backup.sql',
          // Archives
          '/backup.7z',
          '/backup.rar',
          '/site.tar.gz',
          '/www.tar.gz',
          '/public_html.zip'
        ];

        // Test each path
        const testPromises = backupPaths.map(path => {
          const testUrl = origin + path;
          return fetch(testUrl, { method: 'HEAD' })
            .then(response => {
              if (response.ok || response.status === 403 || response.status === 401) {
                foundFiles.push(`[${response.status}] ${testUrl}`);
              }
            })
            .catch(() => {});
        });

        // Wait for all tests to complete
        await Promise.all(testPromises);
        
        const result = [];
        
        if (suspiciousFiles.size > 0) {
          result.push("=== Found in page source ===");
          result.push(...[...suspiciousFiles].sort());
          result.push("");
        }
        
        if (foundFiles.length > 0) {
          result.push("=== Verified accessible files ===");
          result.push(...foundFiles.sort());
        }
        
        if (result.length === 0) {
          result.push("No backup files found");
        }
        
        sendResponse({ result });

      } catch (error) {
        sendResponse({ result: ["Error: " + error.message] });
      }
    })();
    return true;
  }

  // 21. EVENT LISTENERS MAP
  if (request.action === "get_event_listeners") {
    try {
      const listeners = [];
      
      // Get all elements with event listeners
      const allElements = document.querySelectorAll("*");
      const eventTypes = ['click', 'submit', 'change', 'input', 'keydown', 'keyup', 'mouseover', 'mouseout', 'load', 'focus', 'blur'];
      
      allElements.forEach((el, index) => {
        try {
          const tagName = el.tagName.toLowerCase();
          const id = el.id ? `#${el.id}` : "";
          const className = el.className ? `.${el.className.toString().split(' ')[0]}` : "";
          const selector = `${tagName}${id}${className}`;

          // Check for inline event handlers
          Array.from(el.attributes).forEach(attr => {
            try {
              if (attr.name.startsWith("on")) {
                const eventName = attr.name.substring(2);
                listeners.push(`${selector} - ${eventName} (inline)`);
              }
            } catch (e) {}
          });

          // Try to detect addEventListener (limited in content script)
          eventTypes.forEach(eventType => {
            try {
              if (el[`on${eventType}`]) {
                listeners.push(`${selector} - ${eventType} (property)`);
              }
            } catch (e) {}
          });
        } catch (e) {}
      });

      // Check for delegated listeners on document/window
      const windowEvents = [];
      eventTypes.forEach(eventType => {
        try {
          if (window[`on${eventType}`]) {
            windowEvents.push(`window.on${eventType}`);
          }
          if (document[`on${eventType}`]) {
            windowEvents.push(`document.on${eventType}`);
          }
        } catch (e) {}
      });

      const result = [...new Set([...windowEvents, ...listeners])];
      sendResponse({ result: result.length > 0 ? result : ["No event listeners detected (limited visibility)"] });
    } catch (error) {
      sendResponse({ result: ["Error: " + error.message] });
    }
    return true;
  }

  // DEEP SCAN: inline JS + external JS + Wayback
  if (request.action === "get_deep_scan") {
    const allPaths = new Set();

    const extractPaths = text => {
      const matches = text.match(/(\/[a-zA-Z0-9_\-\/\[\]\$]+)/g);
      if (matches) {
        matches.forEach(m => {
          if (m.length < 100 && !m.includes("..") && !m.startsWith("//")) {
            allPaths.add(m);
          }
        });
      }
    };

    // Inline JS
    document.querySelectorAll("script:not([src])").forEach(script => {
      extractPaths(script.innerText);
    });

    // External JS
    const scriptPromises = [...document.querySelectorAll('script[src]')].map(script =>
      fetch(script.src)
        .then(res => res.text())
        .then(extractPaths)
        .catch(() => {})
    );

    // Wayback Machine
    const domain = location.hostname;
    const waybackURL = `https://web.archive.org/cdx/search/cdx?url=${domain}/*&output=json&fl=original&collapse=urlkey`;

    fetch(waybackURL)
      .then(res => res.json())
      .then(json => {
        json.slice(1).forEach(entry => {
          try {
            const path = new URL(entry[0]).pathname;
            allPaths.add(path);
          } catch (e) {}
        });
      })
      .catch(() => {})
      .finally(() => {
        Promise.all(scriptPromises).then(() => {
          sendResponse({ result: [...allPaths].sort() });
        });
      });

    return true;
  }
});

// Auto-detection on page load if enabled
window.addEventListener('load', function() {
  browser.storage.local.get(["autoDetectEnabled"], function(result) {
    if (result.autoDetectEnabled) {
      // Wait a bit for the page to fully load
      setTimeout(() => {
        detectTechnologies().then(detected => {
          if (detected.length > 0) {
            const techList = detected.map(d => {
              if (d.foundIn) {
                return `• ${d.tech} (${d.description})\n  └─ Found: ${d.path} in ${d.foundIn}`;
              } else {
                return `• ${d.tech} (${d.description})\n  └─ Detected path: ${d.path}`;
              }
            }).join("\n\n");
            alert(`🔍 Technologies Auto-Detected!\n\n${techList}`);
          }
        });
      }, 2000);
    }
  });
});
