import { createContext, useContext, useState } from 'react';

const UserSidebarContext = createContext(null);

export const UserSidebarProvider = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    if (window.innerWidth < 1024) {
      setMobileSidebarOpen((p) => !p);
    } else {
      setSidebarOpen((p) => !p);
    }
  };

  return (
    <UserSidebarContext.Provider
      value={{
        sidebarOpen,
        setSidebarOpen,
        mobileSidebarOpen,
        setMobileSidebarOpen,
        toggleSidebar,
      }}
    >
      {children}
    </UserSidebarContext.Provider>
  );
};

export const useUserSidebar = () => useContext(UserSidebarContext);