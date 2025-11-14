# Testing the Task Progress System

## Prerequisites
1. Backend server running on http://localhost:5130
2. Frontend running on http://localhost:5173
3. At least one admin user and one regular user account

## Test Scenario

### Step 1: Setup (As Admin)
1. **Login as Admin**
   - Go to http://localhost:5173
   - Login with admin credentials

2. **Create a Project**
   - Navigate to Projects page
   - Click "New Project"
   - Fill in project details and save

3. **Create a Task and Assign to User**
   - Navigate to Tasks page
   - Click "New Task"
   - Fill in task details:
     - Title: "Test Progress Reporting"
     - Description: "This task is for testing the progress reporting system"
     - Due Date: Tomorrow's date
     - Priority: Medium
     - Project: Select the project created above
     - **Assign To: Select a regular user**
   - Click "Create Task"

### Step 2: User Testing
1. **Login as Regular User**
   - Logout from admin account
   - Login with regular user credentials

2. **Verify Task Assignment**
   - Navigate to Tasks page
   - You should see the task assigned to you
   - Check console logs for debugging info

3. **Test Progress Update**
   - Look for the blue "Update Progress" section on the task card
   - Click "Add Update" button
   - Fill in the progress form:
     - Set progress percentage (e.g., 25%)
     - Add a progress note: "Started working on the task, completed initial research"
   - Click "Send Update"
   - You should see a success toast notification

4. **Test Status Change**
   - Click "Start Task" button to change status to "In Progress"
   - Add another progress update:
     - Set progress to 50%
     - Note: "Halfway done, working on implementation"

### Step 3: Admin Verification
1. **Login as Admin**
   - Logout from user account
   - Login as admin

2. **Check Notifications**
   - Look for notification bell in header with red badge
   - Navigate to Dashboard
   - Check "Progress Notifications" panel for new updates

3. **View Progress History**
   - Navigate to Tasks page
   - Find the task that was updated
   - Look for the "Task Progress Panel" showing progress history
   - Click "View Progress History" to see full timeline

4. **Mark as Read**
   - In the Progress Notifications panel, click "Mark as Read" buttons
   - Or click "Mark All Read" to clear all notifications

## Expected Results

### For Users:
- ✅ Can see tasks assigned to them
- ✅ Can update progress with percentage and notes
- ✅ Can change task status
- ✅ See success notifications when updates are sent
- ✅ Progress updates are saved and visible

### For Admins:
- ✅ Receive real-time notifications for progress updates
- ✅ Can view complete progress history for all tasks
- ✅ Can mark progress updates as read
- ✅ Notification bell shows unread count
- ✅ Dashboard shows progress notifications panel

## Troubleshooting

### If Progress Updates Don't Show:
1. Check browser console for errors
2. Verify user is assigned to the task (check console logs)
3. Ensure task status is not "Done" or "Cancelled"
4. Check network tab for API calls to `/api/taskprogress`

### If Notifications Don't Work:
1. Verify admin user role in console logs
2. Check if progress updates are being created in database
3. Look for API calls to `/api/taskprogress/unread`

### Common Issues:
- **User sees no tasks**: Admin needs to assign tasks to the user
- **No progress section**: Check if user is assigned to the task
- **API errors**: Verify backend is running and database is updated

## Debug Information
The system includes console logging for debugging:
- Current user information
- Task assignment details
- Progress update attempts
- API responses

Check browser console for detailed debugging information.

## Database Verification
You can verify the progress system is working by checking the database:
1. TaskProgress table should contain new records
2. Each record should have TaskId, UserId, ProgressNote, ProgressPercentage
3. IsReadByAdmin should be false for new updates

## API Endpoints to Test Manually
- `GET /api/taskprogress/task/{taskId}` - Get progress for a task
- `POST /api/taskprogress` - Create progress update
- `GET /api/taskprogress/unread` - Get unread updates (admin only)
- `PUT /api/taskprogress/{id}/mark-read` - Mark as read (admin only)
