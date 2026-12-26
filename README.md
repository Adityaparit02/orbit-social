# Orbit: a mini social feed

Sign up, post text or a photo, and like and comment on what others share. Built with **React, Node.js, Express and MongoDB** for the 3W Full Stack Internship assignment, with a look inspired by the TaskPlanet app.

**Live app:** https://orbit-social-sage.vercel.app (the free server sleeps when idle, so the first load can take about a minute)

| Phone | Comments | Desktop |
| --- | --- | --- |
| <img src="docs/feed-phone.png" width="220" alt="Feed on a phone"> | <img src="docs/comments-phone.png" width="220" alt="Comments on a phone"> | <img src="docs/feed-desktop.png" width="480" alt="Feed on a desktop"> |

**Demo login:** `demo@example.com` / `orbit-demo-2026`

## Features

- **Accounts:** sign up and log in with email and password (bcrypt hashes, JWT sessions)
- **Posts:** text, an image, or both; photos are compressed in the browser before upload
- **Public feed:** every post with its username, content, like count and comment count, readable without an account
- **Instant likes and comments:** the screen updates at once and rolls back if the request fails
- **Who liked, who commented:** usernames are saved with each like and comment
- **Cursor pagination** with infinite scroll, sorted by latest, most liked or most commented
- **My posts**, and deleting your own posts and comments
- **Responsive:** bottom navigation on phones, side navigation on desktops

## Run it locally

You need Node.js 20.19 or newer and a MongoDB address (local, or a free Atlas cluster).

```bash
# 1. Back end, on http://localhost:5000
cd backend
npm install
cp .env.example .env      # set MONGODB_URI and JWT_SECRET
npm run seed              # optional: sample posts and the demo login
npm run dev

# 2. Front end, on http://localhost:5173 (in a second terminal)
cd frontend
npm install
cp .env.example .env
npm run dev
```

Run the 18 API tests with `cd backend && npm test`. They use a temporary real MongoDB, which is downloaded on the first run.

## Structure

```
backend/
  src/
    config/        environment and database connection
    models/        User and Post, the only two collections
    routes/        addresses and input rules
    middleware/    login check, validation, upload, rate limits, errors
    controllers/   what each request does
    utils/         feed query, tokens
  seed/            sample data
  tests/           API tests
frontend/
  src/
    api/           every network call
    context/       logged-in user, notifications
    hooks/         feed, comments, infinite scroll
    components/    post card, composer, navigation, and so on
    pages/         feed, login and signup
```

## API

| Method | Path | Login | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/signup` | | Create an account |
| POST | `/api/auth/login` | | Log in |
| GET | `/api/auth/me` | Yes | The current user |
| GET | `/api/posts?sort=&cursor=&limit=&mine=` | | One page of the feed (`mine` needs a login) |
| POST | `/api/posts` | Yes | Create a post (`text`, `image`) |
| DELETE | `/api/posts/:id` | Yes | Delete your own post |
| GET | `/api/posts/:id/image` | | The post's image |
| PUT / DELETE | `/api/posts/:id/like` | Yes | Like / unlike |
| GET | `/api/posts/:id/likes` | | Everyone who liked it |
| GET | `/api/posts/:id/comments?before=` | | Comments, ten at a time |
| POST | `/api/posts/:id/comments` | Yes | Add a comment |
| DELETE | `/api/posts/:id/comments/:commentId` | Yes | Delete your own comment |

## Design decisions

- **Two collections.** Likes and comments are embedded in each post, with the username beside the user id. The feed needs one query and no joins.
- **Images live in the post document.** Render's free disk is wiped on every restart, and GridFS would add two more collections. The browser first shrinks photos to at most 1280 px, the API accepts at most 2 MB, and feed responses carry only the image's address. With many users, object storage such as S3 would be the next step.
- **Cursor pagination, not `skip`.** Each page starts after the last post seen, so it stays fast on deep pages and does not repeat posts when new ones arrive.
- **Atomic likes.** "Add my like only if it is not there" is a single database operation, and `PUT`/`DELETE` can safely be repeated, so double taps never count twice.
- **Token in a header.** The front end and API are on different domains, where browsers such as Safari block cookies. The trade-off is that the token sits in `localStorage`, so the app never renders user content as HTML.
- **Limit.** MongoDB documents can hold 16 MB. That is ample for this project, but a post with very many comments would need its own comments collection.

## Deployment

| Part | Host | Settings |
| --- | --- | --- |
| Database | MongoDB Atlas | Free cluster |
| Back end | Render | Root `backend`; settings are in `render.yaml` |
| Front end | Vercel | Root `frontend`; `VITE_API_URL` = the Render address |

Set `CLIENT_ORIGIN` on Render to the Vercel address so that the browser may call the API.
