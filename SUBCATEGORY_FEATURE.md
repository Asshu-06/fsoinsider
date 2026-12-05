# Sub-Category Feature Implementation

## What's New:
You can now organize examinations with **Categories** and **Sub-Categories**!

## Setup Instructions:

### Step 1: Run SQL Script in Supabase
1. Go to your Supabase dashboard
2. Navigate to SQL Editor
3. Run the file: **add-subcategories.sql**
4. This creates the `exam_subcategories` table and updates `examinations` table

### Step 2: Add Sub-Categories (Admin Panel)
Currently, you need to add subcategories via SQL or we can create an admin page. Here's how to add via SQL:

```sql
-- Add subcategories for a category
INSERT INTO exam_subcategories (category_id, name, description)
VALUES 
  ('category-uuid-here', 'Sub-Category Name 1', 'Description'),
  ('category-uuid-here', 'Sub-Category Name 2', 'Description');
```

To get category UUID:
```sql
SELECT id, name FROM exam_categories;
```

## How It Works:

### When Creating/Editing Exam:
1. **Select Category** (required) - Choose from existing categories
2. **Select Sub-Category** (optional) - Dropdown auto-filters based on selected category
3. If no sub-categories exist for a category, you'll see: "No sub-categories available"

### Display:
- **Admin Examinations List**: Shows category and subcategory (if assigned)
- **Public Examinations Page**: Shows both as badges on exam cards
- **Cascading Dropdowns**: Sub-category dropdown only shows options for selected category

## Features:

✅ **Cascading Dropdowns** - Sub-categories filter based on category selection  
✅ **Optional Field** - You can create exams without sub-categories  
✅ **Auto-Clear** - Changing category clears selected sub-category  
✅ **Visual Display** - Both category and subcategory shown on exam cards  
✅ **Database Relations** - Proper foreign keys and cascading deletes  

## Example Hierarchy:

```
Food Safety
├── Food Handlers Training
├── HACCP Certification
└── Food Hygiene

FSSAI Regulations
├── License & Registration
├── Compliance
└── Labeling Requirements

Health & Safety
├── Workplace Safety
├── Personal Hygiene
└── Emergency Procedures
```

## Modified Files:

1. **add-subcategories.sql** - Database schema (NEW)
2. **src/pages/admin/CreateExamination.jsx** - Added subcategory dropdown
3. **src/pages/admin/Examinations.jsx** - Shows subcategory in list
4. **src/pages/public/Examinations.jsx** - Shows subcategory on exam cards

## Next Steps:

### Option 1: Create Admin UI for Sub-Categories
I can create an admin page where you can:
- View all subcategories
- Add new subcategories
- Edit existing subcategories
- Delete subcategories
- Assign them to categories

### Option 2: Continue Using SQL
Add subcategories directly in Supabase SQL Editor as needed.

**Which option would you like?**

## Testing:

1. Run the SQL script in Supabase
2. Go to Admin → Create Examination
3. Select a category
4. See sub-category dropdown populate (if any exist)
5. Create exam with category + subcategory
6. View on public examinations page

## Commit & Push:

```bash
git add .
git commit -m "Added category and sub-category feature for examinations"
git push origin main
```
