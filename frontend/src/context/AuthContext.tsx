"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useRouter } from "next/navigation";

interface User {
    _id: string;
    name: string;
    email: string;
    role: 'admin' | 'vendor' | 'customer';
    token: string;
    phone?: string;
    profileImage?: string;
    businessDetails?: {
        companyName?: string;
        taxId?: string;
        address?: string;
        phone?: string;
        website?: string;
        description?: string;
        documents?: string[];
    };
    isVerified?: boolean;
    status?: 'active' | 'pending' | 'blocked';
    walletBalance?: number;
}

interface AuthContextType {
    user: User | null;
    token: string | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
    register: (userData: any) => Promise<{ success: boolean; message?: string }>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        // Check for token in localStorage
        const storedToken = localStorage.getItem("token");
        const storedUser = localStorage.getItem("user");

        if (storedToken && storedUser) {
            setToken(storedToken);
            setUser(JSON.parse(storedUser));
        }
        setLoading(false);
    }, []);

    const login = async (email: string, password: string) => {
        try {
            const res = await fetch("http://localhost:5000/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ email, password }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || "Login failed");
            }

            setToken(data.token);
            setUser(data);
            localStorage.setItem("token", data.token);
            localStorage.setItem("user", JSON.stringify(data));

            // Redirect based on role
            if (data.role === 'admin') router.push('/admin');
            else if (data.role === 'vendor') router.push('/vendor');
            else if (data.role === 'customer') router.push('/customer');
            else router.push('/');

            return { success: true };
        } catch (error: any) {
            return { success: false, message: error.message };
        }
    };

    const register = async (userData: any) => {
        try {
            const res = await fetch("http://localhost:5000/api/auth/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(userData),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || "Registration failed");
            }

            setToken(data.token);
            setUser(data);
            localStorage.setItem("token", data.token);
            localStorage.setItem("user", JSON.stringify(data));

            if (data.role === 'admin') router.push('/admin');
            else if (data.role === 'vendor') router.push('/vendor');
            else if (data.role === 'customer') router.push('/customer');
            else router.push('/');

            return { success: true };
        } catch (error: any) {
            return { success: false, message: error.message };
        }
    };

    const logout = () => {
        setUser(null);
        setToken(null);
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        router.push("/login");
    };

    return (
        <AuthContext.Provider value={{ user, token, login, register, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
};
