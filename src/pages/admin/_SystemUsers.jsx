import React, { useEffect, useState } from "react";
import { getAllUsers, createUserEntry, updateUserEntry, deleteUserEntry } from "../../firebase/config";
import { FaUserGroup, FaEnvelope, FaPen, FaTrash, FaPlus, FaXmark, FaKey } from "react-icons/fa6";
import { toast } from "react-toastify";
import useAuthStatus from "../../hooks/useAuthStatus"; 

const SystemUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  
  const { user: currentUser } = useAuthStatus(); 
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentAction, setCurrentAction] = useState("add"); 
  const [selectedUser, setSelectedUser] = useState(null);

  const [formData, setFormData] = useState({ 
      username: "", 
      email: "", 
      password: "", 
      role: "user" 
  });

  const refreshUsers = async () => {
    setLoading(true);
    const data = await getAllUsers();
    setUsers(data);
    setLoading(false);
  };

  useEffect(() => {
    refreshUsers();
  }, []);

  const handleOpenAdd = () => {
    setCurrentAction("add");
    setFormData({ username: "", email: "", password: "", role: "user" }); 
    setIsModalOpen(true);
  };

  const handleOpenEdit = (user) => {
    setCurrentAction("edit");
    setSelectedUser(user);
    setFormData({ 
        username: user.username || "", 
        email: user.email || "", 
        password: "", 
        role: user.role || 'user' 
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (currentUser && id === currentUser.uid) {
        toast.error("You cannot delete your own admin account!");
        return;
    }

    if (window.confirm("Are you sure you want to permanently remove this user?")) {
        const success = await deleteUserEntry(id);
        if (success) refreshUsers();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!formData.username.trim() || !formData.email.trim()) {
        return toast.error("All fields are required.");
    }

    const adminCount = users.filter(u => u.role === "admin").length;
    if (formData.role === "admin") {
        if (currentAction === "add" && adminCount >= 2) {
            return toast.error("System limit reached: Maximum 2 administrators.");
        }
        if (currentAction === "edit" && selectedUser.role !== "admin" && adminCount >= 2) {
            return toast.error("Administrator limit reached. Cannot promote this user.");
        }
    }

    setSubmitting(true);
    let success = false;

    try {
        if (currentAction === "add") {
            if (formData.password.length < 6) {
                toast.warning("Password must be at least 6 characters");
                setSubmitting(false);
                return;
            }

            const userData = {
                username: formData.username.trim(),
                email: formData.email.trim().toLowerCase(),
                role: formData.role
            };

            success = await createUserEntry(userData, formData.password);
        } else {
            success = await updateUserEntry(selectedUser.id, {
                username: formData.username.trim(),
                email: formData.email.trim().toLowerCase(),
                role: formData.role 
            });
        }

        if (success) {
            setIsModalOpen(false);
            refreshUsers();
        }
    } catch (err) {
        console.error("Submission Error:", err);
    } finally {
        setSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-8 bg-gray-50 min-h-screen relative">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-6 sm:mb-8 gap-4 sm:gap-0">
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-1">System Users</h1>
                <p className="text-gray-500 text-sm">Manage authorized administrative and standard users.</p>
            </div>
            <button 
                onClick={handleOpenAdd}
                className="bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 shadow-lg transition-all active:scale-95"
            >
                <FaPlus /> Add User
            </button>
        </div>

        <div className="bg-white rounded-3xl shadow-lg border border-gray-100 overflow-hidden flex flex-col max-h-[80vh]"> 
          <div className="p-4 sm:p-6 border-b border-gray-100 flex items-center gap-3 bg-white z-10">
            <div className="p-3 bg-violet-100 rounded-xl text-violet-500">
                <FaUserGroup className="text-xl" />
            </div>
            <div>
                <h2 className="text-lg font-bold text-gray-800">Authorized Users</h2>
                <p className="text-sm text-gray-500">Total registered: {users.length}</p>
            </div>
          </div>

          <div className="flex-1 overflow-auto scrollbar-thin scrollbar-thumb-violet-200">
            {loading ? (
                <div className="p-8 text-center text-gray-400">Loading directory...</div>
            ) : users.length === 0 ? (
                <div className="p-8 text-center text-gray-400">No users found.</div>
            ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left">
                      <thead className="bg-gray-50 text-gray-500 font-medium text-sm sticky top-0 z-10">
                          <tr>
                              <th className="p-3 sm:p-4 pl-4 sm:pl-6">User Profile</th>
                              <th className="p-3 sm:p-4">Email Address</th>
                              <th className="p-3 sm:p-4">Role</th>
                              <th className="p-3 sm:p-4 text-center">Manage</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                          {users.map((user) => (
                              <tr key={user.id} className="hover:bg-violet-50/50 transition-colors group">
                                  <td className="p-2 sm:p-4 pl-2 sm:pl-6 flex items-center gap-2 sm:gap-3">
                                      <img 
                                          src={user.photoURL || `https://api.dicebear.com/9.x/initials/svg?seed=${user.username || "User"}`} 
                                          alt="avatar" 
                                          className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gray-100 object-cover border border-gray-200"
                                      />
                                      <span className="font-semibold text-gray-700 text-sm sm:text-base">{user.username || "Unknown"}</span>
                                  </td>
                                  <td className="p-2 sm:p-4 text-gray-600 text-xs sm:text-sm">
                                      <div className="flex items-center gap-1 sm:gap-2">
                                          <FaEnvelope className="text-gray-300" /> {user.email}
                                      </div>
                                  </td>
                                  <td className="p-2 sm:p-4">
                                      <span className={`inline-block px-2 sm:px-3 py-1 text-[9px] sm:text-[10px] uppercase tracking-wider font-bold rounded-full 
                                          ${user.role === 'admin' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                                          {user.role || 'user'}
                                      </span>
                                  </td>
                                  <td className="p-2 sm:p-4 text-center">
                                      <div className="flex justify-center gap-1 sm:gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                          <button onClick={() => handleOpenEdit(user)} className="p-2 text-blue-500 hover:bg-blue-100 rounded-lg"><FaPen /></button>
                                          <button onClick={() => handleDelete(user.id)} className="p-2 text-red-500 hover:bg-red-100 rounded-lg"><FaTrash /></button>
                                      </div>
                                  </td>
                              </tr>
                          ))}
                      </tbody>
                  </table>
                </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="bg-white p-6 sm:p-8 rounded-3xl w-full max-w-md shadow-2xl scale-in-center">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl sm:text-2xl font-bold text-gray-800">{currentAction === "add" ? "New User" : "Update User"}</h2>
                    <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full"><FaXmark className="text-xl text-gray-400" /></button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="text-xs font-bold text-gray-400 uppercase">Username</label>
                        <input required type="text" className="w-full border-2 border-gray-100 p-2 sm:p-3 rounded-xl mt-1 outline-none focus:border-violet-500 transition-all" value={formData.username} onChange={(e) => setFormData({...formData, username: e.target.value})} />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-gray-400 uppercase">Email Address</label>
                        <input required type="email" className="w-full border-2 border-gray-100 p-2 sm:p-3 rounded-xl mt-1 outline-none focus:border-violet-500 transition-all" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-gray-400 uppercase">Access Level</label>
                        <select required className="w-full border-2 border-gray-100 p-2 sm:p-3 rounded-xl mt-1 outline-none focus:border-violet-500 transition-all" value={formData.role} onChange={(e) => setFormData({...formData, role: e.target.value})}>
                            <option value="user">Standard User</option>
                            <option value="admin">Administrator</option>
                        </select>
                    </div>
                    
                    {currentAction === "add" && (
                        <div>
                            <label className="text-xs font-bold text-gray-400 uppercase flex items-center gap-1"><FaKey /> Temporary Password</label>
                            <input required type="text" className="w-full border-2 border-gray-100 p-2 sm:p-3 rounded-xl mt-1 outline-none focus:border-violet-500 transition-all" value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} />
                            <p className="text-[9px] sm:text-[10px] text-gray-400 mt-1 uppercase font-bold">Must be 6+ characters</p>
                        </div>
                    )}

                    <button type="submit" disabled={submitting} className="w-full bg-violet-600 hover:bg-violet-700 text-white py-3 sm:py-4 rounded-2xl font-bold transition-all disabled:opacity-50 shadow-lg shadow-violet-100">
                        {submitting ? "Processing..." : currentAction === "add" ? "Create Account" : "Save Changes"}
                    </button>
                </form>
            </div>
        </div>
      )}
    </div>
  );
};

export default SystemUsers;
