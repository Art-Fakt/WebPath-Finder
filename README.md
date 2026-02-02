# 🔍 WebPath Finder Pro

Advanced web enumeration browser extension for security researchers and penetration testers.

![Version](https://img.shields.io/badge/version-3.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)

## ✨ Features

### 📁 Path Enumeration
- **List All Paths** - Extract all internal paths from the current page
- **Next.js Pages** - Extract routes from Next.js `__BUILD_MANIFEST`
- **Wayback Machine** - Get historical paths from Web Archive
- **Deep Scan** - Combine JS analysis + Wayback for comprehensive enumeration

### 🌐 Resource Enumeration
- **Extract External Links** - List all external domains referenced
- **Find API Endpoints** - Detect API calls (fetch, axios, XHR) in JavaScript
- **List Query Parameters** - Extract all GET parameters from page and scripts

### 📦 File Discovery
- **Detect Build Files** - Find webpack bundles, sourcemaps, manifests
- **Find Backup Files** - Detect .bak, .old, .swp and other backup patterns

### 🎯 Advanced Features
- **Get App Parameters** - Extract application-specific parameters
- **Event Listeners Map** - Map all event handlers on the page

## 🚀 Installation

### Firefox
1. Open `about:debugging#/runtime/this-firefox`
2. Click "Load Temporary Add-on"
3. Select `manifest.json` from this directory

### Chrome/Edge
1. Open `chrome://extensions/` or `edge://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select this directory

## 💡 Usage

1. Click the extension icon in your browser toolbar
2. Choose the enumeration function you want to run
3. Results open in a new tab with formatted output

## 🎨 Design

Modern, gradient-based UI with color-coded buttons:
- 💜 **Purple** - Path enumeration
- 🔵 **Blue** - Resource enumeration  
- 🎨 **Pink/Yellow** - File discovery
- 🌊 **Cyan** - Advanced features

## 🔒 Permissions

- `activeTab` - Access current page content
- `tabs` - Open results in new tabs
- `<all_urls>` - Enumerate any website
- `clipboardWrite` - Copy results (legacy feature)

## 📝 License

MIT License - Feel free to use and modify

## 🤝 Contributing

Contributions welcome! Feel free to submit PRs or open issues.

---

**⚠️ Disclaimer**: This tool is for authorized security testing only. Always get permission before testing websites you don't own.
