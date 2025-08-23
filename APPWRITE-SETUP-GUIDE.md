# 🚀 Appwrite Database Setup Guide

Your TrueEmotion app needs an Appwrite database to store journals and stories. Follow these steps:

## 📋 Step 1: Get Your API Key

1. **Go to Appwrite Console**: https://cloud.appwrite.io/console
2. **Select your project**: `truetickman` (Project ID: `68a37e9d0029be8228eb`)
3. **Navigate to**: Settings → API Keys
4. **Create a new API Key**:
   - Name: `TrueEmotion Setup`
   - Scopes: Select **ALL** scopes (or at minimum: `databases.read`, `databases.write`)
5. **Copy the API Key** (you'll need it for the next step)

## 📋 Step 2: Update Setup Script

1. Open `trueemotion/setup-appwrite.cjs`
2. Replace `'your_api_key_here'` with your actual API key
3. Save the file

## 📋 Step 3: Run Setup Script

```bash
cd trueemotion
node setup-appwrite.cjs
```

## 📋 Step 4: Verify Setup

After running the script, check your Appwrite dashboard:

1. **Database**: `truetickman-db` should be created
2. **Collections**:
   - `journals` - For personal journal entries
   - `stories` - For creative stories

## 🎯 What Gets Created

### 📝 Journals Collection
- **title** (string) - Entry title
- **content** (string) - Entry content
- **emotion** (string) - Detected emotion
- **mood** (integer) - Mood rating 1-10
- **tags** (array) - Entry tags
- **isPrivate** (boolean) - Privacy setting
- **createdAt** (datetime) - Creation timestamp
- **updatedAt** (datetime) - Last update
- **userId** (string) - User identifier
- **userName** (string) - User display name

### 📚 Stories Collection
- **title** (string) - Story title
- **content** (string) - Story content
- **summary** (string) - Story summary
- **emotion** (string) - Story emotion
- **genre** (string) - Story genre
- **tags** (array) - Story tags
- **isPublished** (boolean) - Publication status
- **likes** (integer) - Like count
- **views** (integer) - View count
- **createdAt** (datetime) - Creation timestamp
- **updatedAt** (datetime) - Last update
- **userId** (string) - Author identifier
- **userName** (string) - Author name
- **coverImage** (string) - Cover image URL

## 🔧 Troubleshooting

### ❌ "Invalid API Key" Error
- Make sure you copied the API key correctly
- Verify the API key has the right scopes
- Check that you're using the correct project

### ❌ "Permission Denied" Error
- Ensure your API key has `databases.read` and `databases.write` scopes
- Make sure you're the owner/admin of the Appwrite project

### ❌ "Network Error"
- Check your internet connection
- Verify the Appwrite endpoint is correct: `https://fra.cloud.appwrite.io/v1`

## 🎉 After Setup

Once setup is complete, your app will be able to:

1. **📝 Store Journals**: Personal entries with emotions and moods
2. **📚 Create Stories**: Creative writing with community features
3. **🔍 Search & Filter**: Find content by emotions, tags, or text
4. **📊 Analytics**: View statistics and trends

Your live app: https://truetickman.web.app

## 🆘 Need Help?

If you encounter issues:
1. Check the Appwrite console for any error messages
2. Verify your project settings match the configuration
3. Make sure your API key is active and has the right permissions