# Notification System Design

## Stage 1

### Goal

Design REST APIs for a campus notification platform that supports in-app notifications for `Event`, `Result`, and `Placement` updates. The frontend needs predictable contracts for listing notifications, reading a notification, marking notifications as read, and receiving real-time updates.

### Assumptions

- Users are already authenticated by the platform.
- Each request carries the authenticated student identity in an authorization token.
- Notifications are user-specific after fanout, so unread and read state is tracked per student.
- The API uses JSON for request and response bodies.

### Headers

Common request headers:

```http
Authorization: Bearer <jwt>
Content-Type: application/json
Accept: application/json
X-Request-Id: <uuid>
```

Common response headers:

```http
Content-Type: application/json
X-Request-Id: <uuid>
Cache-Control: no-store
```

### Resource Model

Notification object returned to the client:

```json
{
  "id": "0ec9b646-f5d6-4e15-b5b7-b3f1b3158df9",
  "type": "Placement",
  "title": "Interview shortlist published",
  "message": "CSX Corporation shortlisted students for round 1.",
  "priority": 95,
  "isRead": false,
  "createdAt": "2026-05-02T09:15:00Z",
  "readAt": null,
  "metadata": {
    "companyName": "CSX Corporation",
    "ctaLabel": "View details",
    "ctaUrl": "/placements/csx-corporation"
  }
}
```

### Core Actions

The notification platform should support these actions:

- List notifications for the logged-in student
- Filter by unread or by type
- Mark one notification as read
- Mark multiple notifications as read
- Fetch unread count for header badges
- Push real-time notifications to active users

### API Endpoints

#### 1. List Notifications

```http
GET /api/v1/notifications?status=unread&type=Placement&limit=20&cursor=eyJjcmVhdGVkQXQiOiIyMDI2LTA1LTAyVDA5OjE1OjAwWiIsImlkIjoiMGVjOWI2NDYifQ==
```

Purpose:

- Returns notifications for the authenticated student
- Supports filtering and cursor pagination

Query parameters:

- `status`: `all | unread | read`
- `type`: `Event | Result | Placement`
- `limit`: default `20`, max `100`
- `cursor`: opaque pagination token

Response:

```json
{
  "items": [
    {
      "id": "0ec9b646-f5d6-4e15-b5b7-b3f1b3158df9",
      "type": "Placement",
      "title": "Interview shortlist published",
      "message": "CSX Corporation shortlisted students for round 1.",
      "priority": 95,
      "isRead": false,
      "createdAt": "2026-05-02T09:15:00Z",
      "readAt": null,
      "metadata": {
        "companyName": "CSX Corporation",
        "ctaLabel": "View details",
        "ctaUrl": "/placements/csx-corporation"
      }
    }
  ],
  "page": {
    "nextCursor": "eyJjcmVhdGVkQXQiOiIyMDI2LTA1LTAyVDA5OjE0OjAwWiIsImlkIjoiYjE2YyJ9",
    "hasMore": true
  }
}
```

#### 2. Get Notification By ID

```http
GET /api/v1/notifications/{notificationId}
```

Purpose:

- Returns a single notification if it belongs to the logged-in student

Response:

```json
{
  "id": "0ec9b646-f5d6-4e15-b5b7-b3f1b3158df9",
  "type": "Placement",
  "title": "Interview shortlist published",
  "message": "CSX Corporation shortlisted students for round 1.",
  "priority": 95,
  "isRead": false,
  "createdAt": "2026-05-02T09:15:00Z",
  "readAt": null,
  "metadata": {
    "companyName": "CSX Corporation",
    "ctaLabel": "View details",
    "ctaUrl": "/placements/csx-corporation"
  }
}
```

#### 3. Mark One Notification As Read

```http
PATCH /api/v1/notifications/{notificationId}/read
```

Request body:

```json
{
  "read": true
}
```

Response:

```json
{
  "id": "0ec9b646-f5d6-4e15-b5b7-b3f1b3158df9",
  "isRead": true,
  "readAt": "2026-05-02T09:20:15Z"
}
```

#### 4. Mark Multiple Notifications As Read

```http
PATCH /api/v1/notifications/read
```

Request body:

```json
{
  "notificationIds": [
    "0ec9b646-f5d6-4e15-b5b7-b3f1b3158df9",
    "c0e1f2d9-7509-4dd0-a6d4-471b4bfb1ea8"
  ]
}
```

Response:

```json
{
  "updatedCount": 2,
  "readAt": "2026-05-02T09:22:00Z"
}
```

#### 5. Mark All Visible Unread Notifications As Read

```http
PATCH /api/v1/notifications/read-all
```

Request body:

```json
{
  "type": "Placement"
}
```

Response:

```json
{
  "updatedCount": 14
}
```

#### 6. Fetch Unread Count

```http
GET /api/v1/notifications/unread-count
```

Response:

```json
{
  "totalUnread": 18,
  "byType": {
    "Placement": 6,
    "Event": 7,
    "Result": 5
  }
}
```

### Error Contract

Use a consistent error response format:

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Notification not found for this user",
    "requestId": "d0ea9bc7-25c5-4c68-8ac8-83ab9da6d6b8"
  }
}
```

Suggested status codes:

- `200 OK` for reads and successful fetches
- `400 Bad Request` for invalid filters or malformed body
- `401 Unauthorized` for missing or invalid token
- `403 Forbidden` for accessing another student’s notification
- `404 Not Found` when the notification does not exist
- `500 Internal Server Error` for unexpected failures

### Pagination Choice

I would prefer cursor pagination over offset pagination because notification feeds are append-heavy. Cursor pagination avoids duplicates and missing rows when new notifications arrive between requests.

### Real-Time Notification Design

I would use `WebSocket` for real-time delivery to logged-in users.

Flow:

1. Student logs in and loads the notifications page.
2. Frontend opens a WebSocket connection with the bearer token.
3. Backend authenticates the socket and maps `studentId -> connection`.
4. When a new notification is created for that student, backend pushes a small event.
5. Frontend updates the unread badge immediately and prepends the new notification to the list.

Socket event shape:

```json
{
  "event": "notification.created",
  "data": {
    "id": "0ec9b646-f5d6-4e15-b5b7-b3f1b3158df9",
    "type": "Placement",
    "title": "Interview shortlist published",
    "message": "CSX Corporation shortlisted students for round 1.",
    "priority": 95,
    "createdAt": "2026-05-02T09:15:00Z"
  }
}
```

Why WebSocket:

- Low latency for unread badge updates
- Better user experience than frequent polling
- Reduces repeated full-page notification fetches

Fallback:

- If WebSocket is unavailable, the frontend can poll `GET /notifications/unread-count` every 30 to 60 seconds

### Naming And Contract Consistency

- Use plural nouns for collections: `/notifications`
- Use sub-resources for actions on a single entity: `/notifications/{id}/read`
- Use `camelCase` in JSON payloads
- Keep `type` values constrained to `Event`, `Result`, `Placement`
- Keep timestamps in UTC ISO-8601 format

### Summary

This Stage 1 design gives the frontend a clear and predictable contract for listing, reading, and updating notifications while also supporting real-time delivery for a better student experience.

## Stage 2

### Storage Choice

I would choose `PostgreSQL` as the primary database.

Reason:

- Notification data is relational and user-centric
- We need strong filtering on `studentId`, `isRead`, `type`, and `createdAt`
- PostgreSQL supports indexes, partial indexes, partitioning, and JSON metadata
- It is easier to enforce consistency for read-state updates than in a purely schemaless store

I would also add `Redis` as a supporting cache later for unread counts and hot feeds, but PostgreSQL would remain the source of truth.

### Logical Data Model

I would separate notification templates from per-student delivery state.

Tables:

- `students`
- `notifications`
- `student_notifications`

This avoids duplicating the full content repeatedly and keeps per-user read status easy to manage.

### DB Schema

#### students

```sql
CREATE TABLE students (
  id BIGSERIAL PRIMARY KEY,
  roll_no VARCHAR(32) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

#### notifications

```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY,
  notification_type VARCHAR(20) NOT NULL
    CHECK (notification_type IN ('Event', 'Result', 'Placement')),
  title VARCHAR(120) NOT NULL,
  message TEXT NOT NULL,
  priority_score INT NOT NULL DEFAULT 0,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

#### student_notifications

```sql
CREATE TABLE student_notifications (
  student_id BIGINT NOT NULL REFERENCES students(id),
  notification_id UUID NOT NULL REFERENCES notifications(id),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  read_at TIMESTAMPTZ NULL,
  delivered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (student_id, notification_id)
);
```

### Why This Schema Works

- `notifications` stores reusable content and metadata
- `student_notifications` stores fanout state per student
- Read and unread status becomes a lightweight update on the join table
- Batch delivery is easier because a single notification can be linked to many students

### Core Queries

#### Fetch unread notifications for a student

```sql
SELECT
  n.id,
  n.notification_type,
  n.title,
  n.message,
  n.priority_score,
  n.metadata,
  n.created_at,
  sn.is_read,
  sn.read_at
FROM student_notifications sn
JOIN notifications n
  ON n.id = sn.notification_id
WHERE sn.student_id = $1
  AND sn.is_read = FALSE
ORDER BY n.created_at DESC, n.id DESC
LIMIT $2;
```

#### Fetch unread count

```sql
SELECT COUNT(*) AS total_unread
FROM student_notifications
WHERE student_id = $1
  AND is_read = FALSE;
```

#### Mark one notification as read

```sql
UPDATE student_notifications
SET is_read = TRUE,
    read_at = NOW()
WHERE student_id = $1
  AND notification_id = $2
  AND is_read = FALSE;
```

#### Mark all unread placement notifications as read

```sql
UPDATE student_notifications sn
SET is_read = TRUE,
    read_at = NOW()
FROM notifications n
WHERE sn.notification_id = n.id
  AND sn.student_id = $1
  AND sn.is_read = FALSE
  AND n.notification_type = 'Placement';
```

### Index Design

Recommended indexes:

```sql
CREATE INDEX idx_student_notifications_unread
ON student_notifications (student_id, is_read, notification_id);

CREATE INDEX idx_notifications_created_at
ON notifications (created_at DESC, id DESC);

CREATE INDEX idx_notifications_type_created_at
ON notifications (notification_type, created_at DESC, id DESC);
```

For larger scale, I would prefer a partial index for unread rows:

```sql
CREATE INDEX idx_student_notifications_unread_partial
ON student_notifications (student_id, notification_id)
WHERE is_read = FALSE;
```

Why:

- Most user reads focus on unread notifications
- Partial indexes are smaller and faster than indexing all rows equally

### REST APIs Backed By This Schema

- `GET /notifications` queries `student_notifications` + `notifications`
- `PATCH /notifications/{id}/read` updates `student_notifications`
- `GET /notifications/unread-count` aggregates unread rows
- WebSocket events are generated after inserts into `student_notifications`

### Expected Scale Problems As Data Grows

Potential issues:

- Notification tables can grow very fast
- Sorting by latest notifications may become expensive
- Unread count queries may become hot
- Fanout inserts for large student batches can spike write load

### How I Would Solve Those Problems

#### 1. Partitioning

Partition `notifications` by time, for example monthly partitions on `created_at`.

Why:

- Smaller indexes per partition
- Faster pruning for recent data queries
- Easier retention and archive strategy

#### 2. Cache Unread Counts

Store `student:{id}:unread_count` in Redis.

Why:

- Header badge reads are frequent
- Count changes only on insert and mark-read actions
- Cache can be updated incrementally rather than recalculated every time

#### 3. Use Cursor Pagination

Use `(created_at, id)` as the cursor key instead of `OFFSET`.

Why:

- Better performance for deep pagination
- Stable ordering when new notifications are inserted

#### 4. Async Fanout

For bulk delivery such as placement broadcasts, write a notification record once and distribute `student_notifications` rows asynchronously through a queue worker.

Why:

- Keeps API latency low
- Makes retries easier
- Prevents request timeouts during mass notification sends

### SQL vs NoSQL

I would still prefer SQL here because:

- Read and unread updates require transactional consistency
- Query patterns are structured and predictable
- Filtering and ordering requirements fit relational storage well

If scale grows further, I would complement PostgreSQL with Redis or a search/indexing system rather than replacing the source of truth immediately.

### Summary

PostgreSQL with a split `notifications` and `student_notifications` schema gives a clean foundation for correctness, query performance, and future scale. Redis can be added later for unread counts and hot notification feeds, but the relational model remains the best primary choice for this problem.

## Stage 3

### Given Query

```sql
SELECT * FROM notifications
WHERE studentID = 1042 AND isRead = false
ORDER BY createdAt DESC;
```

### Is This Query Accurate?

The query is only partially accurate.

It does express the functional requirement of fetching unread notifications for one student ordered by newest first, but it assumes all user-specific state is stored directly inside a single `notifications` table. In the design I proposed earlier, unread state belongs in `student_notifications`, while notification content belongs in `notifications`.

So the query is conceptually valid, but structurally it is not ideal for a scalable design because:

- it mixes notification content with per-user delivery state
- it selects all columns using `SELECT *`
- it does not limit results
- it may require sorting a large number of unread rows

### Why Is This Query Slow?

The database size in the prompt is large:

- `50,000` students
- `5,000,000` notifications

This query can be slow for a few reasons:

#### 1. Large Scan Cost

If there is no useful index on `(studentID, isRead, createdAt)`, the database may scan a very large portion of the table before filtering rows for one student.

#### 2. Expensive Sort

Even if rows are filtered correctly, sorting matching notifications by `createdAt DESC` can be expensive unless the ordering is supported by the same index.

#### 3. `SELECT *`

Returning every column increases I/O cost. In large tables, fetching unnecessary columns makes queries slower and increases memory pressure.

#### 4. No Pagination

The query fetches all unread notifications for the student. In a real notification feed, the client usually needs only the first page, for example the latest 20 or 50 rows.

### Better Query In The Proposed Schema

Using the split schema from Stage 2:

```sql
SELECT
  n.id,
  n.notification_type,
  n.title,
  n.message,
  n.priority_score,
  n.created_at,
  sn.read_at
FROM student_notifications sn
JOIN notifications n
  ON n.id = sn.notification_id
WHERE sn.student_id = $1
  AND sn.is_read = FALSE
ORDER BY n.created_at DESC, n.id DESC
LIMIT 20;
```

Why this is better:

- avoids `SELECT *`
- returns only needed columns
- paginates the result
- aligns read state with the correct per-student table

### What Would I Change?

I would make four changes.

#### 1. Use A Better Schema

Keep per-user read state in `student_notifications` and notification content in `notifications`. This makes the model more normalized and easier to optimize.

#### 2. Add Proper Indexes

I would use:

```sql
CREATE INDEX idx_student_notifications_student_unread
ON student_notifications (student_id, notification_id)
WHERE is_read = FALSE;

CREATE INDEX idx_notifications_created_id
ON notifications (created_at DESC, id DESC);
```

If the system keeps the single-table structure from the prompt, then the best index would be:

```sql
CREATE INDEX idx_notifications_student_unread_created
ON notifications (studentID, isRead, createdAt DESC);
```

This helps because the database can:

- filter by `studentID`
- filter by `isRead = false`
- already have rows in the needed sort order

#### 3. Add A Limit

The client should fetch only the latest page:

```sql
SELECT
  id,
  notificationType,
  message,
  createdAt
FROM notifications
WHERE studentID = 1042
  AND isRead = FALSE
ORDER BY createdAt DESC
LIMIT 20;
```

#### 4. Use Cursor Pagination

For later pages, I would use:

```sql
SELECT
  id,
  notificationType,
  message,
  createdAt
FROM notifications
WHERE studentID = 1042
  AND isRead = FALSE
  AND (createdAt, id) < ($lastCreatedAt, $lastId)
ORDER BY createdAt DESC, id DESC
LIMIT 20;
```

This scales better than `OFFSET`.

### What Is The Likely Computational Cost?

#### Without A Useful Index

The cost is close to a full-table scan plus sort.

- read complexity: approximately `O(N)`
- sort complexity: approximately `O(K log K)` for the matched rows

Where:

- `N` = total rows in the table
- `K` = rows matched for that student

This becomes expensive at millions of rows.

#### With A Composite Index

The database can jump directly to the relevant key range.

- lookup becomes roughly `O(log N)`
- reading the next page is roughly proportional to the result size

In practice, this is much faster and far more stable under load.

### Should We Add Indexes On Every Column?

No. I would not add indexes on every column.

That suggestion is inefficient because:

- every insert becomes slower
- every update becomes slower
- index storage increases significantly
- many indexes may never be used
- the query planner may get more complexity without benefit

Indexes should be created based on real query patterns, not by indexing every field defensively.

For this use case, the high-value indexes are those supporting:

- student-based filtering
- unread filtering
- created-time ordering
- notification type filtering

### Query To Find Students Who Got A Placement Notification In The Last 7 Days

Using the normalized schema:

```sql
SELECT DISTINCT
  s.id,
  s.roll_no,
  s.full_name,
  s.email
FROM student_notifications sn
JOIN notifications n
  ON n.id = sn.notification_id
JOIN students s
  ON s.id = sn.student_id
WHERE n.notification_type = 'Placement'
  AND n.created_at >= NOW() - INTERVAL '7 days';
```

If the system uses the single-table design from the prompt, the equivalent would be:

```sql
SELECT DISTINCT studentID
FROM notifications
WHERE notificationType = 'Placement'
  AND createdAt >= NOW() - INTERVAL '7 days';
```

### Summary

The original query is slow mainly because it can cause large scans and expensive sorts on a huge table. The right fix is not indexing every column. The right fix is a better schema, targeted composite or partial indexes, selecting only needed columns, and using pagination.

## Stage 4

### Problem

The prompt says notifications are fetched on each page load for every student, and the database is getting overwhelmed. This is both a performance and architecture problem.

The main issues are:

- too many repeated reads
- many users loading mostly unchanged data
- unread count requests becoming very frequent
- expensive feed queries running even when there is no new notification

### Goal

Reduce database pressure while keeping the student experience fast and near real-time.

### Recommended Solution

I would use a combination of:

- Redis caching
- unread count caching
- cursor pagination
- WebSocket push for new notifications
- API response shaping to avoid full-feed reloads

This works better than repeatedly hitting the database on every page load.

### Improved Architecture

#### 1. Cache The First Page Of Notifications

Keep the latest notification page in Redis for each student.

Example cache key:

```text
student:{studentId}:notifications:first_page
```

Why:

- the first page is requested most often
- many users open the app and only need the latest 20 notifications
- repeated DB hits for the same feed can be avoided

Flow:

1. User opens notifications page
2. Backend checks Redis
3. If cached, return cached page immediately
4. If not cached, fetch from DB, return response, and populate cache

#### 2. Cache Unread Counts Separately

Store:

```text
student:{studentId}:unread_count
```

Why:

- unread badge lookups are even more frequent than full feed requests
- the count can be updated incrementally on insert and mark-read operations
- there is no need to count unread rows from the DB on every page load

#### 3. Use WebSocket For New Notifications

When a new notification is delivered:

- backend pushes a small event to connected users
- frontend updates the badge immediately
- frontend may optionally prepend the new notification to the local list

This avoids forcing every page load to perform a full fetch just to detect whether something changed.

#### 4. Use Pagination Instead Of Full Fetches

Only fetch:

- the first page on initial load
- older pages on explicit user scroll or load-more action

This keeps the initial response small and avoids unnecessary heavy queries.

#### 5. Avoid Re-fetching On Every Navigation

The frontend should not request the full feed on every page transition. It should:

- use cached state in memory for the current session
- refresh only when needed
- rely on unread-count polling or WebSocket events for freshness

### API Changes To Support This

Recommended behavior:

- `GET /notifications?limit=20` for initial feed
- `GET /notifications/unread-count` for header badge
- WebSocket event `notification.created` for real-time updates
- `GET /notifications?cursor=...` for older pages

This separates hot-path lightweight operations from heavier feed retrieval.

### Tradeoffs

#### Option 1. DB Query On Every Page Load

Advantages:

- simplest implementation
- always fresh data

Disadvantages:

- high DB load
- poor scalability
- repeated identical queries
- wasted work when nothing has changed

#### Option 2. Redis Cache For Feed And Count

Advantages:

- much faster response times
- lower DB read load
- good fit for repeated hot reads

Disadvantages:

- cache invalidation complexity
- extra infrastructure to maintain
- slight chance of temporary staleness if invalidation is delayed

#### Option 3. WebSocket Push

Advantages:

- best user experience
- near real-time updates
- reduces unnecessary polling

Disadvantages:

- more complex connection management
- requires socket authentication and connection tracking
- reconnection handling is needed

#### Option 4. Polling

Advantages:

- simpler than sockets
- easy fallback

Disadvantages:

- still creates repeated load
- may be delayed between updates
- wasteful if nothing changed

### My Preferred Strategy

I would combine:

- PostgreSQL as source of truth
- Redis for unread counts and first-page feed cache
- WebSocket for real-time updates
- cursor pagination for older notifications

This is a balanced solution because:

- correctness stays in the database
- hot reads are moved to cache
- real-time user experience does not depend on constant DB polling

### Cache Invalidation Strategy

When a new notification is created for a student:

1. insert row into `student_notifications`
2. increment Redis unread count
3. invalidate or refresh first-page cache
4. publish WebSocket event

When a notification is marked as read:

1. update DB row
2. decrement Redis unread count
3. invalidate or refresh first-page cache

This keeps cache and DB reasonably consistent.

### Additional Optimizations

I would also consider:

- response compression for large payloads
- retaining only recent notifications in the hot cache
- archiving old notifications
- precomputing summary data if unread counts become a hotspot

### Summary

The DB is overwhelmed because the current pattern pulls the notification feed too often and treats every page load like a fresh expensive query. The best fix is to keep PostgreSQL as the source of truth but move hot reads to Redis, use cursor pagination, and deliver new notifications with WebSocket instead of repeatedly querying the database.

## Stage 5

### Problem In The Proposed Implementation

Given pseudocode:

```python
function notify_all(student_ids: array, message: string):
    for student_id in student_ids:
        send_email(student_id, message)
        save_to_db(student_id, message)
        push_to_app(student_id, message)
```

This implementation has several reliability and performance problems.

### Shortcomings

#### 1. It Is Sequential And Slow

The loop processes one student at a time. For `50,000` students, that means one failed or slow email provider call delays everyone behind it.

#### 2. It Has No Retry Strategy

If `send_email` fails for 200 students midway, those students may never receive the notification unless the whole job is rerun manually.

#### 3. It Can Create Inconsistent State

The order `send_email -> save_to_db -> push_to_app` is risky.

Example:

- email succeeds
- DB insert fails
- app push is skipped

Now the student receives an email but the platform has no record of the notification in the database. The system becomes inconsistent.

#### 4. It Couples User Request Latency To External Systems

If this logic runs inside an API request, the request will remain open while thousands of email and app delivery operations happen. That can cause timeouts and poor user experience.

#### 5. It Is Not Idempotent

If the job is retried after partial failure, some students may receive duplicate emails or duplicate app notifications unless the system explicitly tracks whether that delivery already happened.

#### 6. It Does Not Scale Operationally

There is no batching, queueing, worker pool, dead-letter handling, or monitoring. For a mass notification workflow, these are essential.

### Should Saving To DB And Sending Email Happen Together?

No, they should not happen as a single tightly coupled synchronous action.

The database write is the source of truth. Email and app delivery should happen asynchronously after the notification has been safely recorded.

Preferred order:

1. create notification record
2. create per-student delivery records
3. publish delivery jobs to queue
4. let workers send email and app notifications independently

This ensures the system can recover and retry without losing the canonical record.

### Recommended Redesign

I would use:

- PostgreSQL for persistent state
- a message queue such as RabbitMQ, Kafka, or SQS
- background workers for email and in-app delivery
- idempotency keys for each student delivery attempt

### Improved Flow

#### Step 1. Accept The Notify-All Request

The API should validate the input and create one notification event record.

#### Step 2. Persist The Source Of Truth

Insert:

- one row in `notifications`
- one row per student in `student_notifications`

This can be done in batches to avoid oversized transactions.

#### Step 3. Publish Delivery Jobs

Push lightweight jobs into a queue:

```json
{
  "notificationId": "c47d2b5b-eaee-4482-ac56-e1a209a38172",
  "studentId": 1042,
  "channels": ["email", "in_app"]
}
```

#### Step 4. Worker Processes Jobs

Workers:

- send email
- push WebSocket or in-app event
- update delivery status
- retry failures with backoff

#### Step 5. Failures Are Retried Safely

If email fails, the job is retried without recreating the notification record. If retries are exhausted, the failed job goes to a dead-letter queue for manual inspection.

### Revised Pseudocode

```python
function notify_all(student_ids: array, title: string, message: string, type: string):
    notification_id = uuid()

    begin_transaction()
    insert_into_notifications(
        id=notification_id,
        notification_type=type,
        title=title,
        message=message,
        created_at=now()
    )

    for batch in chunk(student_ids, 1000):
        bulk_insert_student_notifications(
            notification_id=notification_id,
            student_ids=batch,
            is_read=false,
            delivered_at=now()
        )
    commit_transaction()

    for batch in chunk(student_ids, 1000):
        publish_delivery_jobs(
            notification_id=notification_id,
            student_ids=batch,
            channels=["email", "in_app"]
        )

    return {
        "notificationId": notification_id,
        "acceptedCount": len(student_ids),
        "status": "queued"
    }
```

Worker pseudocode:

```python
function process_delivery_job(job):
    delivery_key = job.notification_id + ":" + job.student_id

    if already_processed(delivery_key):
        return

    try:
        send_email(job.student_id, job.notification_id)
        push_to_app(job.student_id, job.notification_id)
        mark_delivery_success(delivery_key)
    except TemporaryError:
        retry_with_backoff(job)
    except PermanentError:
        move_to_dead_letter_queue(job)
```

### Why This Design Is Better

- API returns quickly
- DB stays the source of truth
- retries are safe and isolated
- partial failures do not lose notification records
- throughput scales with worker count instead of one synchronous loop

### Summary

The original implementation is unreliable because it is sequential, tightly coupled, and inconsistent under partial failure. The correct design is to persist first, then deliver asynchronously through a queue with retries and idempotent workers.

## Stage 6

### Goal

Introduce a Priority Inbox that always shows the top `n` most important unread notifications first. Priority is based on:

- notification type weight
- recency

The prompt says `Placement > Event > Result`, and code must be written to compute the top 10 notifications using the provided Notification API.

### Assumptions

- The provided Notification API response does not include an explicit `isRead` field.
- For this evaluation, I assume all notifications returned by the API are eligible candidates for the unread priority inbox.
- The implementation does not persist notifications locally because the prompt explicitly says not to store them in a database for this stage.

### Weighting Strategy

I assign a base weight by notification type:

- `Placement = 300`
- `Event = 200`
- `Result = 100`

Then I add a recency component derived from the notification timestamp.

Example scoring idea:

```text
priorityScore = typeWeight + recencyBoost
```

Where:

- newer notifications get higher recency boost
- ties are broken by timestamp descending

This guarantees that:

- Placement outranks Event and Result when timestamps are reasonably close
- among notifications of the same type, newer notifications rank first

### Why This Works

The product requirement says importance is a combination of type and recency. A weighted score is simple, explainable, and easy to compute in memory from the API response.

### Backend Implementation Approach

I implemented this stage in the backend app by:

1. calling the provided Notification API
2. mapping each notification to a weighted score
3. sorting by score descending and timestamp descending
4. returning the first 10 notifications

### Sample Priority Logic

```text
Placement = 300
Event = 200
Result = 100
recencyBoost = maxTimestamp - notificationTimestamp (inverted so newer ranks higher)
```

The actual code uses timestamps directly and sorts by:

1. weighted score descending
2. timestamp descending
3. id ascending for deterministic output

### How To Maintain Top 10 Efficiently As New Notifications Arrive

If notifications continue to arrive, recomputing the full sorted list every time is acceptable for small inputs, but for larger scale I would maintain a min-heap of size 10.

Approach:

1. keep top 10 in a min-heap ordered by priority
2. when a new notification arrives, compute its score
3. if heap size is below 10, insert it
4. if heap is full and the new score is higher than the minimum, replace the minimum

Why:

- efficient incremental update
- avoids re-sorting the full set repeatedly
- good fit when notifications arrive continuously

### Summary

For this stage, I used the live Notification API as required, computed a priority score based on `Placement > Event > Result` plus recency, returned the top 10 notifications, and kept the design extensible for efficient continuous updates.
