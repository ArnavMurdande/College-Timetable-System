// File: client/src/pages/InstitutionManagementPage.jsx

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../App';
import toast from 'react-hot-toast';

const InstitutionManagementPage = () => {
  const { userInfo } = useAuth();
  const [institutions, setInstitutions] = useState([]);
  const [newInstitutionName, setNewInstitutionName] = useState('');
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedInstitutionId, setSelectedInstitutionId] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const token = localStorage.getItem('authToken');
  const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  });

  const fetchData = async () => {
    if (userInfo?.role !== 'MASTER_ADMIN') return;
    setIsLoading(true);
    try {
      const [institutionsRes, usersRes] = await Promise.all([
        api.get('/institutions'),
        api.get('/admin/users'),
      ]);
      setInstitutions(institutionsRes.data);
      setUsers(usersRes.data.filter(u => u.role === 'User' || (u.role === 'Faculty' && !u.institutionId)));
    } catch (error) {
      toast.error('Failed to fetch data. Ensure you are logged in as Master Admin.');
    }
    setIsLoading(false);
  };

  useEffect(() => {
    if (token && userInfo) fetchData();
  }, [token, userInfo]);

  const handleCreateInstitution = async (e) => {
    e.preventDefault();
    if (!newInstitutionName.trim()) return toast.error('Institution name cannot be empty.');
    try {
      const response = await api.post('/institutions', { name: newInstitutionName });
      setInstitutions([...institutions, response.data]);
      setNewInstitutionName('');
      toast.success('Institution created successfully!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create institution.');
    }
  };

  // NEW: Handler to delete an institution
  const handleDeleteInstitution = async (institutionId, institutionName) => {
    if (!window.confirm(`Are you sure you want to delete the institution "${institutionName}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/institutions/${institutionId}`);
      toast.success(`Institution "${institutionName}" deleted successfully.`);
      setInstitutions(institutions.filter(inst => inst.id !== institutionId));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete institution.');
    }
  };

  const handleAssignAdmin = async (e) => {
    e.preventDefault();
    if (!selectedUserId || !selectedInstitutionId) return toast.error('Please select a user and an institution.');
    try {
      await api.put(`/admin/users/${selectedUserId}/assign-admin`, { institutionId: parseInt(selectedInstitutionId) });
      toast.success('Admin assigned successfully!');
      fetchData();
      setSelectedUserId('');
      setSelectedInstitutionId('');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to assign admin.');
    }
  };

  if (isLoading) return <div className="text-center p-8">Loading Management Data...</div>;
  if (userInfo?.role !== 'MASTER_ADMIN') return <div className="text-center p-8 bg-red-100 border border-red-400 text-red-700 rounded-lg"><h2 className="text-xl font-bold">Access Denied</h2><p>You do not have permission to view this page.</p></div>;

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      <h1 className="text-3xl font-bold mb-6 text-gray-800 dark:text-gray-100 border-b pb-2 border-gray-300 dark:border-gray-700">Institution Management</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column for Creating and Listing */}
        <div className="space-y-8">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-semibold mb-4 text-gray-700 dark:text-gray-200">Create New Institution</h2>
            <form onSubmit={handleCreateInstitution} className="flex flex-col sm:flex-row gap-4">
              <input type="text" value={newInstitutionName} onChange={(e) => setNewInstitutionName(e.target.value)} placeholder="Enter new institution name" className="flex-grow p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <button type="submit" className="bg-blue-600 text-white font-semibold py-3 px-6 rounded-lg hover:bg-blue-700 transition">Create</button>
            </form>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-semibold mb-4 text-gray-700 dark:text-gray-200">Existing Institutions</h2>
            <ul className="space-y-2 max-h-60 overflow-y-auto">
              {institutions.map(inst => (
                <li key={inst.id} className="flex justify-between items-center p-2 bg-gray-50 dark:bg-gray-700 rounded">
                  <span className="text-gray-800 dark:text-gray-200">{inst.name}</span>
                  <button onClick={() => handleDeleteInstitution(inst.id, inst.name)} className="text-red-500 hover:text-red-700 text-xs font-semibold">DELETE</button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right Column for Assigning Admins */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <h2 className="text-2xl font-semibold mb-4 text-gray-700 dark:text-gray-200">Assign Admin to Institution</h2>
          <form onSubmit={handleAssignAdmin} className="space-y-4">
            <div>
              <label htmlFor="user-select" className="mb-2 font-medium text-gray-600 dark:text-gray-300 block">Select User to Promote</label>
              <select id="user-select" value={selectedUserId} onChange={(e) => setSelectedUserId(e.target.value)} className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">-- Select a User --</option>
                {users.map((user) => ( <option key={user.id} value={user.id}>{user.email}</option> ))}
              </select>
            </div>
            <div>
              <label htmlFor="institution-select" className="mb-2 font-medium text-gray-600 dark:text-gray-300 block">Assign to Institution</label>
              <select id="institution-select" value={selectedInstitutionId} onChange={(e) => setSelectedInstitutionId(e.target.value)} className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">-- Select an Institution --</option>
                {institutions.map(inst => ( <option key={inst.id} value={inst.id}>{inst.name}</option> ))}
              </select>
            </div>
            <div className="pt-2">
              <button type="submit" disabled={!selectedUserId || !selectedInstitutionId} className="w-full bg-green-600 text-white font-semibold py-3 px-6 rounded-lg hover:bg-green-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed">Assign as Admin</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default InstitutionManagementPage;