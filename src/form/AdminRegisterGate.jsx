import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { checkIfAdminExists } from "../firebase/config";

export default function AdminRegisterGate() {
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const checkAdmin = async () => {
      try {
        const exists = await checkIfAdminExists();

        if (!exists) {
          // Allow FIRST admin registration only
          navigate("/admin-register");
        } else {
          toast.error("Administrator already exists.");
          navigate("/login");
        }
      } catch (error) {
        toast.error("Unable to verify administrator status.");
        navigate("/login");
      } finally {
        setLoading(false);
      }
    };

    checkAdmin();
  }, [navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Verifying administrator status...
      </div>
    );
  }

  return null;
}
