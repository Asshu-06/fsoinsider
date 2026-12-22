import { useState, useEffect } from 'react'
import { Plus, Edit, Trash2, Save, X, ChevronDown, ChevronRight } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import PageHeader from '../../components/admin/PageHeader'
import AdminCard from '../../components/admin/AdminCard'

const BundleCategories = () => {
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
    if (!confirm('Are you sure? This will also affect all bundles under this category.')) return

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
    if (!confirm('Are you sure? This will unlink all bundles from this sub-category.')) return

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
      <PageHeader 
        title="Bundle Categories & Sub-Categories"
        description="Manage categories and sub-categories for examination bundles"
      />

      <div className="mb-6 flex gap-3 flex-wrap">
        <button
          onClick={() => {
            setShowCategoryForm(true)
            setEditingCategory(null)
            setCategoryForm({ name: '', description: '' })
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-['DM_Sans']"
        >
          <Plus className="w-5 h-5" />
          New Category
        </button>
        <button
          onClick={() => {
            setShowSubCategoryForm(true)
            setEditingSubCategory(null)
            setSubCategoryForm({ category_id: '', name: '', description: '' })
          }}
          className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition font-['DM_Sans']"
        >
          <Plus className="w-5 h-5" />
          New Sub-Category
        </button>
      </div>

      {/* Categories List */}
      <AdminCard>
        {loading ? (
          <div className="p-6 text-center text-[#64748B] font-['DM_Sans']">Loading...</div>
        ) : categories.length === 0 ? (
          <div className="p-6 text-center text-[#64748B] font-['DM_Sans']">No categories found. Create one to get started!</div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {categories.map((category) => {
              const categorySubCategories = getSubCategoriesForCategory(category.id)
              const isExpanded = expandedCategories.has(category.id)
              
              return (
                <div key={category.id}>
                  {/* Category Row */}
                  <div className="p-4 hover:bg-[#F8FAFC] transition">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        <button
                          onClick={() => toggleCategory(category.id)}
                          className="p-1 hover:bg-[#E2E8F0] rounded transition"
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-5 h-5 text-[#64748B]" />
                          ) : (
                            <ChevronRight className="w-5 h-5 text-[#64748B]" />
                          )}
                        </button>
                        <div className="flex-1">
                          <h3 className="text-lg font-bold text-[#062C45] font-['Merriweather']">{category.name}</h3>
                          {category.description && (
                            <p className="text-sm text-[#64748B] font-['DM_Sans'] mt-1">{category.description}</p>
                          )}
                          <span className="text-xs text-[#94A3B8] font-['DM_Sans'] mt-1 inline-block">
                            {categorySubCategories.length} sub-{categorySubCategories.length === 1 ? 'category' : 'categories'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEditCategory(category)}
                          className="p-2 text-[#168C91] hover:bg-[#168C91]/10 rounded transition"
                          title="Edit Category"
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDeleteCategory(category.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded transition"
                          title="Delete Category"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Sub-categories */}
                  {isExpanded && categorySubCategories.length > 0 && (
                    <div className="bg-[#F8FAFC] border-t border-[#E2E8F0]">
                      {categorySubCategories.map((subCategory) => (
                        <div
                          key={subCategory.id}
                          className="px-4 py-3 ml-12 flex items-center justify-between hover:bg-[#F1F5F9] transition"
                        >
                          <div>
                            <h4 className="font-semibold text-[#062C45] font-['DM_Sans']">{subCategory.name}</h4>
                            {subCategory.description && (
                              <p className="text-sm text-[#64748B] font-['DM_Sans'] mt-1">{subCategory.description}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleEditSubCategory(subCategory)}
                              className="p-2 text-[#168C91] hover:bg-[#168C91]/10 rounded transition"
                              title="Edit Sub-Category"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteSubCategory(subCategory.id)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded transition"
                              title="Delete Sub-Category"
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
      </AdminCard>

      {/* Category Form Modal */}
      {showCategoryForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-[#062C45] font-['Merriweather']">
                  {editingCategory ? 'Edit Category' : 'New Category'}
                </h2>
                <button
                  onClick={() => {
                    setShowCategoryForm(false)
                    setEditingCategory(null)
                  }}
                  className="text-[#64748B] hover:text-[#062C45] transition"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-[#062C45] font-semibold font-['DM_Sans'] mb-2">
                    Category Name *
                  </label>
                  <input
                    type="text"
                    value={categoryForm.name}
                    onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                    className="w-full px-4 py-2.5 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#168C91] font-['DM_Sans']"
                    placeholder="e.g., FSO State Exams"
                  />
                </div>

                <div>
                  <label className="block text-[#062C45] font-semibold font-['DM_Sans'] mb-2">
                    Description
                  </label>
                  <textarea
                    value={categoryForm.description}
                    onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                    rows="3"
                    className="w-full px-4 py-2.5 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#168C91] font-['DM_Sans']"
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
                  className="flex-1 px-4 py-2.5 border border-[#E2E8F0] text-[#64748B] rounded-lg hover:bg-[#F8FAFC] transition font-['DM_Sans'] font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveCategory}
                  className="flex-1 px-4 py-2.5 bg-[#168C91] text-white rounded-lg hover:bg-[#127278] transition flex items-center justify-center gap-2 font-['DM_Sans'] font-semibold"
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
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-[#062C45] font-['Merriweather']">
                  {editingSubCategory ? 'Edit Sub-Category' : 'New Sub-Category'}
                </h2>
                <button
                  onClick={() => {
                    setShowSubCategoryForm(false)
                    setEditingSubCategory(null)
                  }}
                  className="text-[#64748B] hover:text-[#062C45] transition"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-[#062C45] font-semibold font-['DM_Sans'] mb-2">
                    Category *
                  </label>
                  <select
                    value={subCategoryForm.category_id}
                    onChange={(e) => setSubCategoryForm({ ...subCategoryForm, category_id: e.target.value })}
                    disabled={!!editingSubCategory}
                    className="w-full px-4 py-2.5 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#168C91] disabled:bg-[#F8FAFC] font-['DM_Sans']"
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
                  <label className="block text-[#062C45] font-semibold font-['DM_Sans'] mb-2">
                    Sub-Category Name *
                  </label>
                  <input
                    type="text"
                    value={subCategoryForm.name}
                    onChange={(e) => setSubCategoryForm({ ...subCategoryForm, name: e.target.value })}
                    className="w-full px-4 py-2.5 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#168C91] font-['DM_Sans']"
                    placeholder="e.g., Maharashtra FSO"
                  />
                </div>

                <div>
                  <label className="block text-[#062C45] font-semibold font-['DM_Sans'] mb-2">
                    Description
                  </label>
                  <textarea
                    value={subCategoryForm.description}
                    onChange={(e) => setSubCategoryForm({ ...subCategoryForm, description: e.target.value })}
                    rows="3"
                    className="w-full px-4 py-2.5 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#168C91] font-['DM_Sans']"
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
                  className="flex-1 px-4 py-2.5 border border-[#E2E8F0] text-[#64748B] rounded-lg hover:bg-[#F8FAFC] transition font-['DM_Sans'] font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveSubCategory}
                  className="flex-1 px-4 py-2.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition flex items-center justify-center gap-2 font-['DM_Sans'] font-semibold"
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

export default BundleCategories
