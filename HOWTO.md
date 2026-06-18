# How to Install and Use Media Migration

## Installation

### Method 1: Install via Foundry Package Manager (Recommended)
1. Open Foundry VTT
2. Go to "Add-on Modules"
3. Click "Install Module"
4. In the Manifest URL field, paste: `https://github.com/folken88/media-migration/releases/latest/download/module.json`
5. Click "Install"

### Method 2: Manual Installation
1. Download the latest release from [GitHub Releases](https://github.com/folken88/media-migration/releases)
2. Extract the zip file
3. Copy the extracted folder to your Foundry VTT's modules directory
4. Restart Foundry VTT

## Setup

1. Install and set up [Media Optimizer](https://github.com/ghost-fvtt/media-optimizer) first
2. Use Media Optimizer to create WebP versions of your images
3. Enable the Media Migration module in your world

## Usage

### One-Time Migration
1. Open your Foundry VTT world
2. Go to Module Settings
3. Find "Media Migration" section
4. Click the "Run Migration" button
5. Review the pre-migration checklist
6. Click "Begin Migration"
7. Wait for the process to complete
8. Check the chat for a detailed migration report

### Tips
- Always backup your world before running a migration
- The module will only update images that have WebP versions available
- Only the GM can trigger migrations
- The migration process is safe and won't delete any original files

## Troubleshooting

### Common Issues

1. **Migration button not visible**
   - Make sure you're logged in as GM
   - Verify the module is enabled

2. **No images were migrated**
   - Check if Media Optimizer has created WebP versions
   - Verify file permissions
   - Check file paths match exactly

3. **Some images weren't migrated**
   - Only jpg/jpeg/png files are checked for WebP versions
   - File names must match exactly (case-sensitive)
   - WebP version must be in the same directory

### Getting Help

If you encounter issues:
1. Check the browser console for error messages
2. Visit our [GitHub Issues](https://github.com/folken88/media-migration/issues) page
3. Create a new issue with:
   - Description of the problem
   - Steps to reproduce
   - Console error messages
   - Foundry VTT version
   - Module version 