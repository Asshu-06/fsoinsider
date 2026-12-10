import { useState, useEffect } from 'react'
import { Plus, Search, Edit, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { showToast } from '../../utils/toast'
import PageHeader from '../../components/admin/PageHeader'
import AdminButton from '../../components/admin/AdminButton'
import ResponsiveModal from '../../components/admin/ResponsiveModal'
import ResponsiveTable from '../../components/admin/ResponsiveTable'
import AdminCard from '../../components/admin/AdminCard'

const CourseCategories = () => {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  })

  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('course_categories')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setCategories(data || [])
    } catch (error) {
      console.error('Error fetching categories:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      fetchCategories()
      return
    }

    try {
      const { data, error } = await supabase
        .from('course_categories')
        .select('*')
        .ilike('name', `%${searchQuery}%`)
        .order('created_at', { ascending: false })

      if (error) throw error
      setCategories(data || [])
    } catch (error) {
      console.error('Error searching categories:', error)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      if (editingCategory) {
        const { error } = await supabase
          .from('course_categories')
          .update(formData)
          .eq('id', editingCategory.id)

        if (error) throw error
      } else {
        const { error } = await supabase
          .from('course_categories')
          .insert([formData])

        if (error) throw error
      }

      setShowModal(false)
      setEditingCategory(null)
      setFormData({ name: '', description: '' })
      fetchCategories()
      showToast.success(editingCategory ? 'Category updated successfully!' : 'Category created successfully!')
    } catch (error) {
      console.error('Error saving category:', error)
      showToast.error('Error saving category')
    }
  }

  const handleEdit = (category) => {
    setEditingCategory(category)
    setFormData({
      name: category.name,
      description: category.description || ''
    })
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this category?')) return

    try {
      const { error } = await supabase
        .from('course_categories')
        .delete()
        .eq('id', id)

      if (error) throw error
      fetchCategories()
      showToast.success('Category deleted successfully!')
    } catch (error) {
      console.error('Error deleting category:', error)
      showToast.error('Error deleting category')
    }
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
  }

  const columns = [
    {
      key: 'name',
      label: 'Name',
      render: (row) => (
        <div className="font-medium text-[#102A3A] font-['DM_Sans']">{row.name}</div>
      )
    },
    {
      key: 'description',
      label: 'Description',
      render: (row) => (
        <div className="text-[#64748B] font-['DM_Sans'] line-clamp-2">
          {row.description || '-'}
        </div>
      )
    },
    {
      key: 'created_at',
      label: 'Created Date',
      render: (row) => (
        <div className="text-[#64748B] font-['DM_Sans']">{formatDate(row.created_at)}</div>
      )
    }
  ]

  const actions = [
    {
      label: 'Edit',
      icon: Edit,
      variant: 'ghost',
      onClick: handleEdit
    },
    {
      label: 'Delete',
      icon: Trash2,
      variant: 'ghost',
      onClick: (row) => handleDelete(row.id)
    }
  ]

  return (
    <div className="max-w-full">
      {/* Header */}
      <PageHeader
        title="Course Categories"
        description="Manage course categories"
        count={categories.length}
        action={
          <AdminButton
            onClick={() => {
              setEditingCategory(null)
              setFormData({ name: '', description: '' })
              setShowModal(true)
            }}
            icon={Plus}
            fullWidth={false}
          >
            Add Category
          </AdminButton>
        }
      />

      {/* Search Bar */}
      <AdminCard className="mb-6" padding="compact">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search categories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full px-4 py-2.5 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#168C91] focus:border-transparent font-['DM_Sans'] text-sm"
            />
          </div>
          <AdminButton
            onClick={handleSearch}
            icon={Search}
            variant="primary"
            fullWidth={false}
            className="sm:w-auto"
          >
            Search
          </AdminButton>
        </div>
      </AdminCard>

      {/* Categories Table */}
      <ResponsiveTable
        data={categories}
        columns={columns}
        actions={actions}
        loading={loading}
        emptyMessage="No categories found"
      />

      {/* Modal */}
      <ResponsiveModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false)
          setEditingCategory(null)
          setFormData({ name: '', description: '' })
        }}
        title={editingCategory ? 'Edit Category' : 'Add New Category'}
        footer={
          <div className="flex flex-col-reverse sm:flex-row gap-3">
            <AdminButton
              variant="ghost"
              onClick={() => {
                setShowModal(false)
                setEditingCategory(null)
                setFormData({ name: '', description: '' })
              }}
              fullWidth
            >
              Cancel
            </AdminButton>
            <AdminButton
              variant="primary"
              onClick={handleSubmit}
              fullWidth
            >
              {editingCategory ? 'Update' : 'Create'}
            </AdminButton>
          </div>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#102A3A] font-['DM_Sans'] mb-2">
              Category Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              className="w-full px-4 py-2.5 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#168C91] focus:border-transparent font-['DM_Sans'] text-sm"
              placeholder="Enter category name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#102A3A] font-['DM_Sans'] mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows="4"
              className="w-full px-4 py-2.5 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#168C91] focus:border-transparent font-['DM_Sans'] text-sm resize-none"
              placeholder="Enter category description"
            />
          </div>
        </form>
      </ResponsiveModal>
    </div>
  )
}

export default CourseCategories
