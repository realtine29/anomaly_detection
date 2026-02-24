import React, { useState} from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { adminRegister} from "../firebase/config"; // Make sure 'db' is your firestore instance
import AuthLayout from "../layouts/AuthLayout";
import { FaEye, FaEyeSlash } from "react-icons/fa6";

export default function AdminRegisterForm() {
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();


    const handleRegister = async (e) => {
        e.preventDefault();

        if (password.length < 6) {
            return toast.warning("Password must be at least 6 characters.");
        }

        setLoading(true);
        try {
            const user = await adminRegister(username, email, password);

            if (user) {
                toast.success("Administrator created successfully!");
                navigate("/login");
            }
        } catch (error) {
            toast.error("Failed to create administrator.");
        } finally {
            setLoading(false);
        }
    };

    
    return (
        <AuthLayout>
            <div className='bg-white px-10 py-12 rounded-3xl border-2 border-gray-100 shadow-xl w-full max-w-[450px] relative z-10'>
                <h1 className='text-3xl font-semibold mb-2 text-violet-600'>Admin Authorization</h1>
                <p className='font-medium text-gray-500 mb-8'>
                    Register the first system administrator.
                </p>

                <form onSubmit={handleRegister} className="space-y-4">
                    <div>
                        <label className='text-lg font-medium text-gray-700'>Username</label>
                        <input
                            required
                            className='w-full border-2 border-gray-100 rounded-xl p-3 mt-1 outline-none focus:ring-2 focus:ring-violet-500'
                            placeholder='Full Name or Username'
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                        />
                    </div>

                    <div>
                        <label className='text-lg font-medium text-gray-700'>Email</label>
                        <input
                            required
                            type="email"
                            className='w-full border-2 border-gray-100 rounded-xl p-3 mt-1 outline-none focus:ring-2 focus:ring-violet-500'
                            placeholder='admin@example.com'
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>

                    <div className="relative">
                        <label className='text-lg font-medium text-gray-700'>Password</label>
                        <div className="relative">
                            <input
                                required
                                type={showPassword ? "text" : "password"}
                                className='w-full border-2 border-gray-100 rounded-xl p-3 mt-1 pr-12 outline-none focus:ring-2 focus:ring-violet-500'
                                placeholder='Create password'
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 mt-1"
                            >
                                {showPassword ? <FaEyeSlash size={20} /> : <FaEye size={20} />}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className='w-full mt-6 py-3 rounded-xl bg-violet-600 text-white text-lg font-bold hover:bg-violet-700 transition-all disabled:opacity-50 shadow-lg'
                    >
                        {loading ? "Processing..." : "Register Administrator"}
                    </button>

                    <div className='mt-6 text-center pt-4 border-t border-gray-50'>
                        <button 
                            type="button" 
                            onClick={() => navigate("/login")} 
                            className='text-violet-600 text-sm font-bold hover:underline'
                        >
                            Back to User Login
                        </button>
                    </div>
                </form>
            </div>
        </AuthLayout>
    );
}
