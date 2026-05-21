# GitHub Pages Deployment Guide

This project has been configured for deployment to GitHub Pages.

## Configuration

The following changes have been made to support GitHub Pages deployment:

### 1. Vite Configuration (`vite.config.ts`)
- Added `base: "/Magical-Fantasy-Land/"` to set the correct base path for the repository

### 2. Package.json Scripts
- Added `deploy` script for manual deployment: `npm run deploy`
- Requires `gh-pages` package (install with: `npm install --save-dev gh-pages`)

### 3. GitHub Actions Workflow (`.github/workflows/deploy.yml`)
- Automatically builds and deploys to GitHub Pages on every push to `main` branch
- Handles dependency installation, TypeScript compilation, and Vite build

## Setup Instructions

### Initial Setup

1. **Enable GitHub Pages in repository settings:**
   - Go to your repository on GitHub
   - Navigate to Settings → Pages
   - Under "Build and deployment":
     - Select "GitHub Actions" as the source
     - Save

2. **Verify the workflow:**
   - Go to Actions tab in your GitHub repository
   - You should see the "Deploy to GitHub Pages" workflow

### Automatic Deployment

- Any push to the `main` branch will automatically trigger the deployment
- The built site will be available at: `https://yourusername.github.io/Magical-Fantasy-Land/`

### Manual Deployment (Optional)

If you want to deploy manually using the `gh-pages` package:

```bash
# Install gh-pages if not already installed
npm install --save-dev gh-pages

# Deploy
npm run deploy
```

## Important Notes

- **Base Path:** The site is served from `/Magical-Fantasy-Land/` subdirectory. All routes should be relative to this path.
- **Build Output:** The Vite build outputs to the `dist/` folder, which GitHub Actions deploys automatically.
- **Node Version:** The workflow uses Node.js 18. Update in `.github/workflows/deploy.yml` if needed.
- **Dist Folder:** The `dist/` folder is ignored in `.gitignore` and only exists after building.

## Troubleshooting

### Deployment fails
- Check the Actions tab for error logs
- Ensure your GitHub Pages settings are configured correctly
- Verify that `package-lock.json` or `package.json` is committed to the repository

### Site shows 404 errors
- Ensure all internal links use relative paths
- Check that the base path `/Magical-Fantasy-Land/` is correctly set in `vite.config.ts`
- Clear browser cache and try again

### Build fails locally
- Run `npm install` to ensure all dependencies are installed
- Check that TypeScript compilation works: `npx tsc --noEmit`
- Try `npm run build` to test the build process
