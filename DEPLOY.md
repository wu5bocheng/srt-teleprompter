# Deploy to GitHub Pages

## Quick Deploy Steps

1. **Create a GitHub repository**
   - Go to [GitHub](https://github.com) and create a new repository
   - Name it (e.g., `srt-teleprompter`)
   - Don't initialize with README, .gitignore, or license

2. **Initialize and push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit: SRT Teleprompter web app"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
   git push -u origin main
   ```

3. **Enable GitHub Pages**
   - Go to your repository on GitHub
   - Click **Settings** → **Pages**
   - Under **Source**, select **Deploy from a branch**
   - Select **main** branch and **/ (root)** folder
   - Click **Save**
   - Your site will be available at: `https://YOUR_USERNAME.github.io/YOUR_REPO_NAME/`

## Alternative: Using GitHub CLI

If you have GitHub CLI installed:
```bash
gh repo create srt-teleprompter --public --source=. --remote=origin --push
gh repo view --web
# Then enable Pages in Settings
```

## Notes

- GitHub Pages serves static files from the root directory
- The app works entirely client-side, no server needed
- Make sure `index.html` is in the root directory
- After enabling Pages, it may take a few minutes to deploy
