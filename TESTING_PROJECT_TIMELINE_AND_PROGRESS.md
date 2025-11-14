# Testing Project Timeline Validation & Enhanced Progress System

## Prerequisites
- Backend: http://localhost:5130 (running)
- Frontend: http://localhost:5173 (running)
- Admin account and regular user account

## Feature 1: Project Timeline Validation

### Test Scenario 1: Project Timeline Enforcement

#### Setup (As Admin):
1. **Create a Project with Specific Dates**
   - Login as Admin
   - Go to Projects page
   - Create project: "Test Timeline Project"
   - Start Date: Today + 2 days
   - End Date: Today + 30 days
   - Save project

2. **Test Task Creation with Invalid Dates**
   - Go to Tasks page
   - Click "New Task"
   - Fill in title and description
   - **Select the project first** (notice project dates shown in dropdown)
   - Try to set due date BEFORE project start date
   - **Expected**: Date picker should prevent selection
   - Try to set due date AFTER project end date
   - **Expected**: Date picker should prevent selection

3. **Test Task Creation with Valid Dates**
   - Select due date within project timeline
   - Complete task creation
   - **Expected**: Task created successfully

4. **Test Backend Validation**
   - Use browser dev tools to modify date constraints
   - Try to submit task with invalid date
   - **Expected**: Server returns error message about project timeline

#### Expected Results:
- ✅ Project selection is required first
- ✅ Due date field is disabled until project is selected
- ✅ Date picker is constrained to project timeline
- ✅ Helper text shows valid date range
- ✅ Server validates and rejects invalid dates
- ✅ Clear error messages for timeline violations

## Feature 2: Enhanced Progress System with Access Control

### Test Scenario 2: User Progress Reporting

#### Setup (As Admin):
1. **Create and Assign Task**
   - Create a task within project timeline
   - Assign to a regular user
   - Save task

#### Testing (As Regular User):
1. **Login as Regular User**
   - Logout from admin
   - Login with regular user credentials

2. **Test Progress Update Access**
   - Navigate to Tasks page
   - **Expected**: See blue "Update Progress" section on assigned tasks
   - **Expected**: See informational banner about progress tracking

3. **Test Enhanced Progress Form**
   - Click "Add Update" on assigned task
   - Fill in progress form:
     - **Progress Percentage**: Set to 25%
     - **What have you accomplished**: "Completed initial research and setup"
     - **Challenges**: "Need clarification on requirements"
     - **Next Steps**: "Will start implementation after meeting"
   - Submit update
   - **Expected**: Success message and form closes

4. **Test Progress Visibility**
   - **Expected**: User can only see their own progress updates
   - **Expected**: Progress history shows their updates

#### Testing (As Admin):
1. **Login as Admin**
   - Check notification bell for new progress updates
   - **Expected**: Red badge with count of unread updates

2. **Test Admin Progress Access**
   - Go to Dashboard
   - **Expected**: See "Progress Notifications" panel with new updates
   - **Expected**: See formatted progress with challenges and next steps

3. **Test Progress History Access**
   - Go to Tasks page
   - **Expected**: See full progress history for all tasks
   - **Expected**: Can mark progress as read

### Test Scenario 3: Access Control Validation

#### Test User Isolation:
1. **Create Multiple Users and Tasks**
   - Admin creates tasks for User A and User B
   - Each user adds progress to their tasks

2. **Test Access Restrictions**
   - Login as User A
   - **Expected**: Can only see progress for tasks assigned to them
   - **Expected**: Cannot see User B's progress updates
   - **Expected**: Cannot add progress to tasks not assigned to them

3. **Test Admin Access**
   - Login as Admin
   - **Expected**: Can see all progress updates from all users
   - **Expected**: Can view complete progress history for any task

## Expected Error Messages

### Project Timeline Errors:
- "Project must be selected first"
- "Task due date (YYYY-MM-DD) cannot be before project start date (YYYY-MM-DD)"
- "Task due date (YYYY-MM-DD) cannot be after project end date (YYYY-MM-DD)"

### Progress Access Errors:
- "You can only view progress for tasks assigned to you"
- "You can only add progress to tasks assigned to you"

## Key Features to Verify

### Project Timeline:
- ✅ Project-first workflow in task creation
- ✅ Dynamic date constraints based on project
- ✅ Client-side and server-side validation
- ✅ Clear error messages for violations
- ✅ Helper text showing valid date ranges

### Enhanced Progress System:
- ✅ Structured progress reporting (accomplishments, challenges, next steps)
- ✅ Role-based access control (admin vs user)
- ✅ User isolation (users only see their own progress)
- ✅ Real-time notifications for admins
- ✅ Comprehensive progress history

## Troubleshooting

### If Project Timeline Validation Fails:
1. Check browser console for JavaScript errors
2. Verify project has valid start/end dates
3. Check server logs for validation errors
4. Ensure date format is correct (YYYY-MM-DD)

### If Progress Access Control Fails:
1. Verify user roles in JWT token
2. Check task assignment (assignedToUserId)
3. Verify API endpoints return correct HTTP status codes
4. Check browser network tab for API responses

### Common Issues:
- **Date picker not constrained**: Check if project is selected first
- **Progress section not showing**: Verify task is assigned to current user
- **Access denied errors**: Check user role and task assignment
- **Timeline validation bypassed**: Ensure both client and server validation

## Database Verification

### Check Project Timeline Enforcement:
```sql
-- Verify no tasks exist outside project timeline
SELECT t.Title, t.DueDate, p.StartDate, p.EndDate 
FROM Tasks t 
JOIN Projects p ON t.ProjectId = p.Id 
WHERE t.DueDate < p.StartDate OR t.DueDate > p.EndDate;
```

### Check Progress Access Control:
```sql
-- Verify progress updates are properly isolated
SELECT tp.*, t.AssignedToUserId, u.Email 
FROM TaskProgress tp 
JOIN Tasks t ON tp.TaskId = t.Id 
JOIN Users u ON tp.UserId = u.Id 
WHERE tp.UserId != t.AssignedToUserId; -- Should return no results
```

## Success Criteria

Both features are working correctly when:
1. **Project Timeline**: All tasks are created within project boundaries with proper validation
2. **Progress System**: Users can share detailed progress with proper access control
3. **Error Handling**: Clear, helpful error messages for all validation failures
4. **Security**: Proper role-based access control prevents unauthorized access
5. **User Experience**: Intuitive workflow with helpful guidance and feedback
