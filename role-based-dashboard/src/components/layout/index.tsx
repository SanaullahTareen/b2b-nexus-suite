import React from 'react';

const Layout: React.FC = ({ children }) => {
    return (
        <div>
            <header>
                <h1>Dashboard</h1>
                <nav>
                    <ul>
                        <li><a href="/admin">Admin Dashboard</a></li>
                        <li><a href="/vendor">Vendor Dashboard</a></li>
                        <li><a href="/user">User Dashboard</a></li>
                    </ul>
                </nav>
            </header>
            <main>
                {children}
            </main>
            <footer>
                <p>© 2023 Your Company</p>
            </footer>
        </div>
    );
};

export default Layout;