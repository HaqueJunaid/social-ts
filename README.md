# Social API Backend

An Express and TypeScript API for authentication, user profiles, posts, likes, and comments. The service uses MongoDB for persistence, SMTP for email, and Cloudinary for image uploads.

## Contents

- [Getting started](#getting-started)
- [Configuration](#configuration)
- [API reference](#api-reference)
- [Examples](#examples)

## Getting started

### Prerequisites

- Node.js and npm
- MongoDB (local or hosted)
- A Cloudinary account for image uploads
- SMTP credentials (Gmail SMTP is configured; use a Gmail app password)

### Install dependencies

Run from the project root:

```sh
npm install
```

## Configuration

Create a `.env` file in the project root and provide the required service credentials:

```env
PORT=3000
MONGO_URI=mongodb://127.0.0.1:27017/
DB_NAME=social

SMTP_USER=your-email@gmail.com
SMTP_PASS=your-gmail-app-password

JWT_SECRET_BASE=replace-with-a-long-random-secret
JWT_ACCESS_SECRET=replace-with-a-different-long-random-secret
JWT_REFRESH_SECRET=replace-with-another-long-random-secret

CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret
```

> **Security:** The database connection is formed by concatenating `MONGO_URI` and `DB_NAME`, so keep the trailing slash shown above. Set all JWT secrets explicitly; the source includes fallback access and refresh secrets that are not suitable for real use. `.env` is ignored by Git. Never commit credentials.

### Start the server

Start the development server in TypeScript watch mode:

```sh
npm run dev
```

The API is available at `http://localhost:<PORT>`. The project currently defines a `dev` script only; build and test scripts are not configured.

## API reference

- Protected routes accept an access token in `Authorization: Bearer <access-token>` or an `accessToken` cookie. Login and successful repeated registration return the access token in the response body. The refresh token is set as an HTTP-only `refreshToken` cookie.
- **Base URL:** `http://localhost:3000` (adjust the port to match `PORT`).
- **Request formats:** JSON requests use `Content-Type: application/json`. The server also parses URL-encoded bodies. Image uploads use `multipart/form-data`.
- **Image uploads:** JPG/JPEG and PNG files are accepted up to 2 MB.
- **Token lifetime:** Access tokens expire after 15 minutes; refresh tokens expire after 7 days.
- **Responses:** Most successful responses use `{ success, statusCode, message, data }`. Error response shapes vary by controller and middleware.

### Routes

#### Health

| Method | Path | Authorization | Body | Purpose |
| --- | --- | --- | --- | --- |
| `GET` | `/api/health` | None | None | Returns a server-up message. |

#### Authentication · `/api/auth`

| Method | Path | Authorization | Request | Purpose |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/` | None | `multipart/form-data`: `email` and `password` required; optional `username` and `profileImage` file | Register. Sends a verification email. Username, if supplied, must be alphanumeric and at least 6 characters; password must be alphanumeric and at least 6 characters. If the account is already verified, this route instead logs in and returns an access token. |
| `POST` | `/api/auth/verify-email?token=<token>` | None | Query parameter `token`; no body required | Verify the email address. Use the token from the email. |
| `POST` | `/api/auth/login` | None | JSON: `{ "email": "person@example.com", "password": "secret123" }` | Log in; returns an access token and sets the refresh-token cookie. |
| `GET` | `/api/auth/logout` | Required | None | Logs out and invalidates the current token version. |
| `POST` | `/api/auth/refreshToken` | Refresh-token cookie required | No body; send the `refreshToken` cookie | Returns a new access token. |
| `POST` | `/api/auth/change-password` | Required | JSON: `{ "oldPassword": "old123", "newPassword": "new123", "confirmPassword": "new123" }` | Changes the signed-in user's password. Passwords must be alphanumeric and at least 6 characters; confirmation must match. |
| `POST` | `/api/auth/forgot-password` | None | JSON: `{ "email": "person@example.com" }` | Sends a password-reset email. |
| `POST` | `/api/auth/reset-password?token=<token>` | None | Query parameter `token`; JSON: `{ "newPassword": "new123", "confirmPassword": "new123" }` | Resets the password using the emailed token. Passwords must be alphanumeric and at least 6 characters; confirmation must match. |

Email verification and password-reset links currently point to local URLs. Their API handlers are `POST` routes, although opening the links in a browser sends `GET`; submit the token to the documented `POST` endpoint from an API client.

#### Users · `/api/user`

| Method | Path | Authorization | Request | Purpose |
| --- | --- | --- | --- | --- |
| `GET` | `/api/user/` | Required | None | Fetch the current user's profile; the user document is returned directly in `data`. |
| `GET` | `/api/user/posts` | Required | None | List the current user's posts; the posts array is returned directly in `data`. |
| `PUT` | `/api/user/updateBio` | Required | JSON: `{ "bio": "A short bio" }` | Update the current user's bio. If supplied, bio must contain at least 6 characters. |
| `PUT` | `/api/user/updateProfileImage` | Required | `multipart/form-data`: file field `newProfileImage` | Upload a profile image. The current controller returns the uploaded file details but does not save the image URL to the user record. |
| `GET` | `/api/user/:userId` | None | URL parameter `userId`; no body | List posts for the specified user; the posts array is returned directly in `data`. |
| `POST` | `/api/user/follow/:followingId` | Required | URL parameter `followingId`; no body | Follow the specified user using the `followUser` controller. The target user must exist, and users cannot follow themselves or follow the same user twice. |
| `DELETE` | `/api/user/follow/:followingId` | Required | URL parameter `followingId`; no body | Unfollow the specified user using the `unfollowUser` controller. The user must already be followed. |

> **Follow controller note:** `unfollowUser` currently has an inverted MongoDB ObjectId check, so it rejects valid `followingId` values. Correct that check in the controller before relying on the unfollow endpoint.

#### Posts · `/api/post`

| Method | Path | Authorization | Request | Purpose |
| --- | --- | --- | --- | --- |
| `GET` | `/api/post/` | None | None | List all posts with owner username, bio, profile image, post image, caption, likes, timestamps, and `totalComments`, plus the total count. `data` is an array containing one object with `posts` and `totalPosts`. No pagination is implemented. |
| `POST` | `/api/post/` | Required | `multipart/form-data`: required text field `postCaption`; optional file field `postImage` | Create a post for the signed-in user. Uploaded images are stored in Cloudinary; the created post is returned directly in `data`. |
| `DELETE` | `/api/post/:postId` | Required | URL parameter `postId`; no body | Delete a post belonging to the signed-in user. If the post has an image, the controller also requests its removal from Cloudinary. Returns empty `data`; returns an error if no matching owned post is found. |
| `POST` | `/api/post/like/:postId` | Required | URL parameter `postId`; no body | Toggle the signed-in user's like on the post (like/unlike). Liking returns empty `data`; unliking returns the previous like record(s) in `data`. |
| `POST` | `/api/post/comment/:postId` | Required | URL parameter `postId`; JSON: `{ "comment": "Nice post!" }` | Add a comment to an existing post as the signed-in user. A non-empty `comment` is required; success returns empty `data`. |
| `GET` | `/api/post/comment/:postId` | None | URL parameter `postId`; no body | List comments for the post, including each comment's owner username and profile image. The post reference is omitted from each returned comment. |
| `PATCH` | `/api/post/comment/:commentId` | Required | URL parameter `commentId`; JSON: `{ "content": "Updated comment" }` | Edit a comment created by the signed-in user. A non-empty `content` is required; success returns empty `data`. |
| `DELETE` | `/api/post/comment/:commentId` | Required | URL parameter `commentId`; no body | Delete a comment created by the signed-in user. Returns the deleted comment in `data`. |

Post captions are required and trimmed. Post image uploads accept JPG/JPEG and PNG up to 2 MB. User post lists may be empty.

> **Comments:** Creation and editing require authentication. Only the comment owner can edit or delete a comment; retrieval is public. Comment requests return `200 OK`. New comments are stored with their owner, post, and timestamps, but the creation response does not include the created comment.

## Examples

The examples below use `localhost:3000`. Replace the token and resource ID placeholders with values from your environment.

### Register

```sh
curl -X POST http://localhost:3000/api/auth/ \
  -F "email=person@example.com" \
  -F "password=secret123" \
  -F "username=person01" \
  -F "profileImage=@./profile.jpg"
```

### Log in and access a protected route

```sh
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"person@example.com\",\"password\":\"secret123\"}"

curl http://localhost:3000/api/user/ \
  -H "Authorization: Bearer <access-token>"
```

### Create a post

```sh
curl -X POST http://localhost:3000/api/post/ \
  -H "Authorization: Bearer <access-token>" \
  -F "postCaption=Hello world" \
  -F "postImage=@./photo.jpg"
```

### Delete a post

```sh
curl -X DELETE http://localhost:3000/api/post/<post-id> \
  -H "Authorization: ******"
```

### Comment on a post

```sh
curl -X POST http://localhost:3000/api/post/comment/<post-id> \
  -H "Authorization: Bearer <access-token>" \
  -H "Content-Type: application/json" \
  -d "{\"comment\":\"Nice post!\"}"
```

### Retrieve comments

```sh
curl http://localhost:3000/api/post/comment/<post-id>
```

### Edit or delete a comment

```sh
curl -X PATCH http://localhost:3000/api/post/comment/<comment-id> \
  -H "Authorization: ******" \
  -H "Content-Type: application/json" \
  -d "{\"content\":\"Updated comment\"}"

curl -X DELETE http://localhost:3000/api/post/comment/<comment-id> \
  -H "Authorization: ******"
```

### List a user's posts

```sh
curl http://localhost:3000/api/user/<user-id>
```

### Follow or unfollow a user

```sh
curl -X POST http://localhost:3000/api/user/follow/<user-id> \
  -H "Authorization: ******"

curl -X DELETE http://localhost:3000/api/user/follow/<user-id> \
  -H "Authorization: ******"
```
