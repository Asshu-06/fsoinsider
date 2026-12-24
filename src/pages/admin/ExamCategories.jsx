import { useState, useEffect } from 'react'
import { Plus, Edit, Trash2, Save, X, ChevronDown, ChevronRight } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const ExamCategories = () => {
  const [categories, setCategories] = useState([])
  const [subCategories, setSubCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [expandedCategories, setExpandedCategories] = useState(new Set())
  
  // Category form state
  const [showCategoryForm, setShowCategoryForm] = useState(false)
  const [editingCategory, setEditingCategory] = useState(null)
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' })
  
  // Sub-category form state
  const [showSubCategoryForm, setShowSubCategoryForm] = useState(false)
  const [editingSubCategory, setEditingSubCategory] = useState(null)
  const [subCategoryForm, setSubCategoryForm] = useState({ category_id: '', name: '', description: '' })

  useEffect(() => {
    fetchCategories()
    fetchSubCategories()
  }, [])

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('exam_categories')
        .select('*')
        .order('name')

      if (error) throw error
      setCategories(data || [])
    } catch (error) {
      console.error('Error fetching categories:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchSubCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('exam_subcategories')
        .select('*')
        .order('name')

      if (error) throw error
      setSubCategories(data || [])
    } catch (error) {
      console.error('Error fetching sub-categories:', error)
    }
  }

  const toggleCategory = (categoryId) => {
    const newExpanded = new Set(expandedCategories)
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId)
    } else {
      newExpanded.add(categoryId)
    }
    setExpandedCategories(newExpanded)
  }

  // Category CRUD operations
  const handleSaveCategory = async () => {
    if (!categoryForm.name.trim()) {
      alert('Category name is required')
      return
    }

    try {
      if (editingCategory) {
        const { error } = await supabase
          .from('exam_categories')
          .update(categoryForm)
          .eq('id', editingCategory.id)

        if (error) throw error
        alert('Category updated successfully')
      } else {
        const { error } = await supabase
          .from('exam_categories')
          .insert([categoryForm])

        if (error) throw error
        alert('Category created successfully')
      }

      setShowCategoryForm(false)
      setEditingCategory(null)
      setCategoryForm({ name: '', description: '' })
      fetchCategories()
    } catch (error) {
      console.error('Error saving category:', error)
      alert('Error saving category: ' + error.message)
    }
  }

  const handleEditCategory = (category) => {
    setEditingCategory(category)
    setCategoryForm({ name: category.name, description: category.description || '' })
    setShowCategoryForm(true)
  }

  const handleDeleteCategory = async (id) => {
    if (!confirm('Are you sure? This will also delete all sub-categories and examinations under this category.')) return

    try {
      const { error } = await supabase
        .from('exam_categories')
        .delete()
        .eq('id', id)

      if (error) throw error
      alert('Category deleted successfully')
      fetchCategories()
      fetchSubCategories()
    } catch (error) {
      console.error('Error deleting category:', error)
      alert('Error deleting category: ' + error.message)
    }
  }

  // Sub-category CRUD operations
  const handleSaveSubCategory = async () => {
    if (!subCategoryForm.category_id) {
      alert('Please select a category')
      return
    }
    if (!subCategoryForm.name.trim()) {
      alert('Sub-category name is required')
      return
    }

    try {
      if (editingSubCategory) {
        const { error } = await supabase
          .from('exam_subcategories')
          .update({
            name: subCategoryForm.name,
            description: subCategoryForm.description
          })
          .eq('id', editingSubCategory.id)

        if (error) throw error
        alert('Sub-category updated successfully')
      } else {
        const { error } = await supabase
          .from('exam_subcategories')
          .insert([subCategoryForm])

        if (error) throw error
        alert('Sub-category created successfully')
      }

      setShowSubCategoryForm(false)
      setEditingSubCategory(null)
      setSubCategoryForm({ category_id: '', name: '', description: '' })
      fetchSubCategories()
    } catch (error) {
      console.error('Error saving sub-category:', error)
      alert('Error saving sub-category: ' + error.message)
    }
  }

  const handleEditSubCategory = (subCategory) => {
    setEditingSubCategory(subCategory)
    setSubCategoryForm({
      category_id: subCategory.category_id,
      name: subCategory.name,
      description: subCategory.description || ''
    })
    setShowSubCategoryForm(true)
  }

  const handleDeleteSubCategory = async (id) => {
    if (!confirm('Are you sure? This will unlink all examinations from this sub-category.')) return

    try {
      const { error } = await supabase
        .from('exam_subcategories')
        .delete()
        .eq('id', id)

      if (error) throw error
      alert('Sub-category deleted successfully')
      fetchSubCategories()
    } catch (error) {
      console.error('Error deleting sub-category:', error)
      alert('Error deleting sub-category: ' + error.message)
    }
  }

  const getSubCategoriesForCategory = (categoryId) => {
    return subCategories.filter(sub => sub.category_id === categoryId)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Exam Categories & Sub-Categories</h1>
        <div className="flex gap-2">
          <button
            onClick={() => {
              setShowCategoryForm(true)
              setEditingCategory(null)
              setCategoryForm({ name: '', description: '' })
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            <Plus className="w-5 h-5" />
            Add Category
          </button>
          <button
            onClick={() => {
              setShowSubCategoryForm(true)
              setEditingSubCategory(null)
              setSubCategoryForm({ category_id: '', name: '', description: '' })
            }}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
          >
            <Plus className="w-5 h-5" />
            Add Sub-Category
          </button>
        </div>
      </div>

      {/* Categories List */}
      <div className="bg-white rounded-lg shadow">
        {loading ? (
          <div className="p-6 text-center text-gray-500">Loading...</div>
        ) : categories.length === 0 ? (
          <div className="p-6 text-center text-gray-500">No categories found</div>
        ) : (
          <div className="divide-y divide-gray-200">
            {categories.map((category) => {
              const categorySubCategories = getSubCategoriesForCategory(category.id)
              const isExpanded = expandedCategories.has(category.id)
              
              return (
                <div key={category.id}>
                  {/* Category Row */}
                  <div className="p-4 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        <button
                          onClick={() => toggleCategory(category.id)}
                          className="p-1 hover:bg-gray-200 rounded"
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-5 h-5 text-gray-600" />
                          ) : (
                            <ChevronRight className="w-5 h-5 text-gray-600" />
                          )}
                        </button>
                        <div className="flex-1">
                          <h3 className="text-lg font-bold text-gray-900">{category.name}</h3>
                          {category.description && (
                            <p className="text-sm text-gray-600">{category.description}</p>
                          )}
                          <span className="text-xs text-gray-500 mt-1 inline-block">
                            {categorySubCategories.length} sub-categories
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEditCategory(category)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                          title="Edit"
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDeleteCategory(category.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded"
                          title="Delete"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Sub-categories */}
                  {isExpanded && categorySubCategories.length > 0 && (
                    <div className="bg-gray-50 border-t border-gray-200">
                      {categorySubCategories.map((subCategory) => (
                        <div
                          key={subCategory.id}
                          className="px-4 py-3 ml-12 flex items-center justify-between hover:bg-gray-100"
                        >
                          <div>
                            <h4 className="font-medium text-gray-900">{subCategory.name}</h4>
                            {subCategory.description && (
                              <p className="text-sm text-gray-600">{subCategory.description}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleEditSubCategory(subCategory)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                              title="Edit"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteSubCategory(subCategory.id)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Category Form Modal */}
      {showCategoryForm && (
        <div className="fixed inset-0 bg-white/40 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-md">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">
                  {editingCategory ? 'Edit Category' : 'Add New Category'}
                </h2>
                <button
                  onClick={() => {
                    setShowCategoryForm(false)
                    setEditingCategory(null)
                  }}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Category Name *
                  </label>
                  <input
                    type="text"
                    value={categoryForm.name}
                    onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Food Safety"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Description
                  </label>
                  <textarea
                    value={categoryForm.description}
                    onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                    rows="3"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Optional description"
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowCategoryForm(false)
                    setEditingCategory(null)
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveCategory}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
                >
                  <Save className="w-5 h-5" />
                  {editingCategory ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sub-Category Form Modal */}
      {showSubCategoryForm && (
        <div className="fixed inset-0 bg-white/40 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-md">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">
                  {editingSubCategory ? 'Edit Sub-Category' : 'Add New Sub-Category'}
                </h2>
                <button
                  onClick={() => {
                    setShowSubCategoryForm(false)
                    setEditingSubCategory(null)
                  }}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Category *
                  </label>
                  <select
                    value={subCategoryForm.category_id}
                    onChange={(e) => setSubCategoryForm({ ...subCategoryForm, category_id: e.target.value })}
                    disabled={!!editingSubCategory}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:bg-gray-100"
                  >
                    <option value="">Select Category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Sub-Category Name *
                  </label>
                  <input
                    type="text"
                    value={subCategoryForm.name}
                    onChange={(e) => setSubCategoryForm({ ...subCategoryForm, name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="e.g., Food Handlers Training"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Description
                  </label>
                  <textarea
                    value={subCategoryForm.description}
                    onChange={(e) => setSubCategoryForm({ ...subCategoryForm, description: e.target.value })}
                    rows="3"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="Optional description"
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowSubCategoryForm(false)
                    setEditingSubCategory(null)
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveSubCategory}
                  className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center justify-center gap-2"
                >
                  <Save className="w-5 h-5" />
                  {editingSubCategory ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ExamCategories
