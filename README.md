# Blog with Embedded Comments and Likes (FSD Practical – Set 6)

A simple, beginner-friendly REST API built with **Node.js**, **Express.js**, **MongoDB Atlas**, and **Mongoose** using CommonJS (`require`) syntax. Comments are stored as **embedded subdocuments** directly inside each `Post` document.

## Project Structure

```text
blog-comments-likes/
├── models/
│   └── Post.js                         # Mongoose Post schema with embedded Comment schema
├── routes/
│   └── postRoutes.js                   # All 6 REST API routes
├── postman/
│   └── Blog_API_Set6.postman_collection.json
├── .env.example                        # Placeholder environment variables
├── .gitignore                          # Ignores node_modules and .env
├── package.json
├── server.js                           # Express app & MongoDB Atlas startup
└── README.md
```

## 1. Set Up MongoDB Atlas (Manual Step)

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create/sign in to a free account.
2. Create a **free (M0) cluster**.
3. Under **Security → Database Access**, click **Add New Database User**:
   - Choose **Password** authentication.
   - Enter a username and strong password (avoid special characters like `@`, `/`, `:`, `?`, `#`, or URL-encode them if used).
   - Give the user **Read and write to any database** privileges.
4. Under **Security → Network Access**, click **Add IP Address**:
   - For college lab/home testing, click **Allow Access from Anywhere** (`0.0.0.0/0`), or add your current IP address.
5. Go to **Database → Connect → Drivers** (Node.js) and copy the connection string. It looks like:
   ```text
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
6. Add your database name (for example `blogDB`) right before `?`:
   ```text
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/blogDB?retryWrites=true&w=majority
   ```
7. Copy `.env.example` to `.env` in the project root:
   ```powershell
   Copy-Item .env.example .env
   ```
8. Open `.env` and replace the placeholder `MONGODB_URI` with your actual Atlas connection string (keep `PORT=3000` or change if needed). Never commit `.env` to Git.

## 2. Install & Run

```powershell
npm install
npm start
```

The server only starts listening **after** MongoDB Atlas connects successfully:

```text
Connected to MongoDB Atlas successfully.
Server is running at http://localhost:3000
```

## 3. REST API Endpoints

| # | Method | Endpoint | Purpose | Success Status |
|---|--------|----------|---------|----------------|
| 1 | `POST` | `/posts` | Create a new post | `201 Created` |
| 2 | `GET` | `/posts` | List all posts sorted by `likes` descending | `200 OK` |
| 3 | `POST` | `/posts/:id/comments` | Add an embedded comment to a post | `201 Created` |
| 4 | `PATCH` | `/posts/:id/like` | Increment a post's `likes` by 1 | `200 OK` |
| 5 | `DELETE` | `/posts/:id/comments/:commentId` | Delete an embedded comment | `200 OK` |
| 6 | `GET` | `/posts/search?text=keyword` | Case-insensitive search on `title` / `content` | `200 OK` |

### Error Status Codes Handled
- `400 Bad Request` – Missing/blank fields, invalid JSON syntax, missing `?text=` query param, invalid MongoDB ObjectId format
- `404 Not Found` – Post ID not found, comment ID not found in that post, or unknown route
- `500 Internal Server Error` – Unexpected server errors

## 4. Testing with Postman

1. Open **Postman**.
2. Click **Import** and select `postman/Blog_API_Set6.postman_collection.json`.
3. The collection defines three variables:
   - `baseUrl`: `http://localhost:3000`
   - `postId`: automatically filled when you run **1. Create Post**
   - `commentId`: automatically filled when you run **3. Add Comment to Post**
4. Run the requests in order:
   1. **1. Create Post** (`POST {{baseUrl}}/posts`)
      - Sample body:
        ```json
        {
          "title": "Getting Started with MongoDB Atlas",
          "content": "MongoDB Atlas is a cloud database that stores comments directly embedded inside each blog post document.",
          "author": "Aarav Sharma"
        }
        ```
      - Verify `201 Created`, `likes: 0`, `comments: []`, and note `postId` is saved automatically.
   2. **2. List All Posts** (`GET {{baseUrl}}/posts`)
      - Create a second post and like it more times, then re-run to verify posts are sorted by `likes` descending.
   3. **3. Add Comment to Post** (`POST {{baseUrl}}/posts/{{postId}}/comments`)
      - Sample body:
        ```json
        {
          "user": "Priya Nair",
          "text": "Great explanation! Embedded comments make fetching a post very fast."
        }
        ```
      - Verify `201 Created` and note `commentId` is saved automatically.
   4. **4. Like Post (+1)** (`PATCH {{baseUrl}}/posts/{{postId}}/like`)
      - Run once or multiple times and verify `likes` increments by 1 each time.
   5. **5. Search Posts** (`GET {{baseUrl}}/posts/search?text=mongodb`)
      - Try different casings like `MONGODB` or `Atlas` to confirm case-insensitive search on both `title` and `content`.
   6. **6. Delete Embedded Comment** (`DELETE {{baseUrl}}/posts/{{postId}}/comments/{{commentId}}`)
      - Verify `200 OK` and confirm the comment is removed from `post.comments`.
5. **Recommended Error-Handling Checks (in Postman):**
   - `POST /posts` with `{ "title": "" }` → expects `400`
   - `PATCH /posts/not-a-valid-id/like` → expects `400`
   - `PATCH /posts/64f000000000000000000000/like` → expects `404`
   - `DELETE /posts/{{postId}}/comments/{{commentId}}` a second time (after deleting) → expects `404`
   - `GET /posts/search` (missing `text`) → expects `400`

## 5. How to Verify Comments Are Actually Embedded

1. **Via API (`GET /posts`):** Every post object returned contains its own `comments` array with objects shaped like `{ "_id": "...", "user": "...", "text": "...", "date": "..." }`.
2. **In MongoDB Atlas UI:**
   - Open your cluster → **Browse Collections** → select your database (`blogDB`).
   - Confirm there is **only one collection**: `posts` (no separate `comments` collection).
   - Expand any document in `posts` and inspect its `comments` array field — each comment is stored directly inside that Post document.
