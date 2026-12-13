import { useState, useRef, useEffect } from "react";
import { Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import NotificationToast from "../components/NotificationToast";
import CookieConsent from "../components/CookieConsent";
import PillNav from "./PillNav";
import {
  FiMenu, FiX, FiGrid, FiMessageCircle, FiSearch,
  FiBell, FiUser, FiLogOut, FiLogIn,
  FiChevronDown, FiPlus, FiPlayCircle, FiEdit, FiMusic,
  FiSun, FiMoon, FiGift
} from "react-icons/fi";

export default function Layout() {
  const { user, logout, notificationCount, chatUnreadCount, connectionStatus, streak } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [postModalOpen, setPostModalOpen] = useState(false);
  const profileRef = useRef(null);
  const postModalRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (postModalRef.current && !postModalRef.current.contains(e.target)) {
        setPostModalOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    if (user && location.pathname === "/") {
      navigate("/feed", { replace: true });
    }
  }, [user, location.pathname, navigate]);

  const handleLogout = async () => {
    setMenuOpen(false);
    setProfileOpen(false);
    await logout();
    navigate("/");
  };

  const isActive = (path) => {
    if (path === "/") return location.pathname === "/";
    if (path === "/feed") return location.pathname === "/feed";
    if (path.startsWith("/profile")) return location.pathname.startsWith("/profile");
    return location.pathname.startsWith(path);
  };

  const badgeFor = (label) => {
    if (label === "Alerts") return notificationCount;
    if (label === "Chat") return chatUnreadCount;
    return 0;
  };

  const navLinks = user
    ? [
        { to: "/feed", label: "Feed", icon: FiGrid },
        { to: "/currents", label: "Currents", icon: FiPlayCircle },
        { to: "/search", label: "Search", icon: FiSearch },
        { to: "/chat", label: "Chat", icon: FiMessageCircle },
        { to: "/notifications", label: "Alerts", icon: FiBell },
      ]
    : [
        { to: "/feed", label: "Feed", icon: FiGrid },
        { to: "/currents", label: "Currents", icon: FiPlayCircle },
        { to: "/search", label: "Search", icon: FiSearch },
        { to: "/login", label: "Log in", icon: FiLogIn },
      ];

  const bottomItems = user
    ? [
        { label: 'Feed', href: '/feed', icon: <FiGrid size={20} /> },
        { label: 'Currents', href: '/currents', icon: <FiPlayCircle size={20} /> },
        { label: 'Search', href: '/search', icon: <FiSearch size={20} /> },
        { label: 'Chat', href: '/chat', icon: <FiMessageCircle size={20} />, badge: chatUnreadCount },
        {
          label: 'Profile',
          href: `/profile/${user.username}`,
          icon: (
            <img
              src={user.avatar_url || `https://ui-avatars.com/api/?name=${user.username}&background=0d9488&color=fff&bold=true`}
              alt={user.username}
              className="w-6 h-6 rounded-full object-cover ring-2 ring-white/80 dark:ring-zinc-700"
            />
          )
        }
      ]
    : [
        { label: 'Feed', href: '/feed', icon: <FiGrid size={20} /> },
        { label: 'Currents', href: '/currents', icon: <FiPlayCircle size={20} /> },
        { label: 'Search', href: '/search', icon: <FiSearch size={20} /> },
        { label: 'Log in', href: '/login', icon: <FiLogIn size={20} /> }
      ];

  const activeBottomHref =
    bottomItems.find(
      (item) =>
        location.pathname === item.href ||
        (item.href !== "/feed" && location.pathname.startsWith(`${item.href}/`))
    )?.href || location.pathname;

  const isFixedViewport =
    location.pathname === "/" ||
    location.pathname.startsWith("/currents") ||
    location.pathname.startsWith("/chat");

  const isProfileRoute = location.pathname.startsWith("/profile");

  return (
    <div className={`${isFixedViewport ? "h-dvh overflow-hidden" : "min-h-screen"} bg-white dark:bg-zinc-950 text-gray-900 dark:text-gray-100`}>
{location.pathname !== "/" && !location.pathname.startsWith("/currents") && (
  <nav className={`fixed top-0 z-50 w-full bg-white/90 dark:bg-zinc-950/90 backdrop-blur border-b border-gray-200 dark:border-gray-700 ${location.pathname.startsWith("/chat") ? "hidden md:block" : ""}`}>
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2 shrink-0 md:gap-0">
            <Link to={user ? "/feed" : "/"} className="hidden md:flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-tide-600 to-flow-600 flex items-center justify-center overflow-hidden shadow-md shadow-tide-200 dark:shadow-tide-900/30">
                <img src="/No4.png" alt="Vibeflow" className="w-full h-full object-cover" />
              </div>
              <span className="text-lg font-extrabold tracking-wide bg-gradient-to-r from-tide-600 via-flow-600 to-coral-500 bg-clip-text text-transparent drop-shadow-sm">
                Vibeflow
              </span>
            </Link>
            {user && (
              <button
                onClick={() => setPostModalOpen(true)}
                className="p-2 text-gray-600 dark:text-gray-300 hover:text-tide-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"
              >
                <FiPlus size={22} />
              </button>
            )}
          </div>

          <span className="md:hidden text-lg font-extrabold tracking-wide bg-gradient-to-r from-tide-600 via-flow-600 to-coral-500 bg-clip-text text-transparent drop-shadow-sm">
            Vibeflow
          </span>

          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => {
              const count = badgeFor(link.label);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-xl transition-all duration-200 ${
                    isActive(link.to)
                      ? "bg-tide-50 dark:bg-tide-900/20 text-tide-600"
                      : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100"
                  }`}
                >
                  <div className="relative">
                    <link.icon size={18} />
                    {count > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 bg-coral-500 text-white text-[10px] font-bold min-w-[16px] h-4 flex items-center justify-center rounded-full px-1">
                        {count > 99 ? "99+" : count}
                      </span>
                    )}
                  </div>
                  {link.label}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {user && (
              <div className="relative group hidden md:block" title={connectionStatus === "connected" ? "Live" : connectionStatus === "connecting" ? "Connecting..." : "Offline"}>
                <span className={`block w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-gray-900 ${
                  connectionStatus === "connected" ? "bg-green-500" :
                  connectionStatus === "connecting" ? "bg-yellow-400 animate-pulse" :
                  "bg-gray-400"
                }`} />
              </div>
            )}
            {user ? (
              <div className="relative" ref={profileRef}>
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-all duration-200"
                >
                  <img
                    src={user.avatar_url || `https://ui-avatars.com/api/?name=${user.username}&background=0d9488&color=fff&bold=true`}
                    alt={user.username}
                    className="w-7 h-7 rounded-full object-cover ring-2 ring-white dark:ring-gray-800"
                  />
                  <span className="hidden sm:block text-sm font-medium text-gray-700 dark:text-gray-300 max-w-[100px] truncate">
                    {user.username}
                  </span>
                  <FiChevronDown
                    size={14}
                    className={`text-gray-400 transition-transform duration-200 ${
                      profileOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                    {profileOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-xl shadow-black/5 dark:shadow-black/20 py-1.5 z-50">
                    <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700 mb-1">
                      <p className="font-semibold text-sm">{user.username}</p>
                      <p className="text-xs text-gray-500 truncate">{user.email}</p>
                      {streak.current > 0 && (
                        <p className="text-xs mt-1">
                          <span className="inline-flex items-center gap-1 text-amber-500">
                            <span>🔥</span> {streak.current} day{streak.current !== 1 ? "s" : ""}
                          </span>
                        </p>
                      )}
                    </div>
                    <Link
                      to={`/profile/${user.username}`}
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition"
                    >
                      <FiUser size={16} className="text-gray-400" />
                      Profile
                    </Link>
                    <Link
                      to="/invite"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition"
                    >
                      <FiGift size={16} />
                      Invite friends
                    </Link>
                    <Link
                      to="/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition"
                    >
                      <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94 1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                      Settings
                    </Link>
                    <div className="border-t border-gray-100 dark:border-gray-700 mt-1 pt-1">
                      <button
                        onClick={() => { toggleTheme(); setProfileOpen(false); }}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 w-full text-left transition"
                      >
                        {theme === "dark" ? <FiSun size={16} /> : <FiMoon size={16} />}
                        {theme === "dark" ? "Light mode" : "Dark mode"}
                      </button>
                      <button
                        onClick={handleLogout}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 w-full text-left transition"
                      >
                        <FiLogOut size={16} />
                        Log out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : null}

            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="md:hidden relative p-2 text-gray-600 dark:text-gray-300 hover:text-tide-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"
              aria-label={notificationCount > 0 ? `Menu, ${notificationCount} unread notifications` : "Menu"}
            >
              <span className="relative block">
                {menuOpen ? <FiX size={20} /> : <FiMenu size={20} />}
                {user && notificationCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-coral-500 text-white text-[10px] font-bold min-w-[16px] h-4 flex items-center justify-center rounded-full px-1">
                    {notificationCount > 99 ? "99+" : notificationCount}
                  </span>
                )}
              </span>
            </button>
          </div>
        </div>
      </nav>
      )}

      {menuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 md:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <div
        className={`fixed top-14 right-0 z-50 h-full w-64 bg-white dark:bg-zinc-900 border-l border-gray-200 dark:border-gray-700 transform transition-transform duration-200 ease-in-out md:hidden ${
          menuOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="p-4 space-y-1">
          {user ? (
            <>
              <div className="flex items-center gap-3 p-3 border-b border-gray-200 dark:border-gray-700 mb-2">
                <img
                  src={user.avatar_url || `https://ui-avatars.com/api/?name=${user.username}&background=0d9488&color=fff&bold=true`}
                  alt=""
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div>
                  <p className="font-semibold text-sm">{user.username}</p>
                  <p className="text-xs text-gray-500">{user.email}</p>
                </div>
              </div>
              {navLinks.concat(
                { to: `/profile/${user.username}`, label: "Profile", icon: FiUser },
                { to: "/invite", label: "Invite", icon: FiGift }
              ).map((link) => {
                const count = badgeFor(link.label);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMenuOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition ${
                      isActive(link.to)
                        ? "bg-tide-50 dark:bg-tide-900/20 text-tide-600"
                        : "hover:bg-gray-100 dark:hover:bg-gray-700"
                    }`}
                  >
                    <div className="relative">
                      <link.icon size={18} />
                      {count > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 bg-coral-500 text-white text-[10px] font-bold min-w-[16px] h-4 flex items-center justify-center rounded-full px-1">
                          {count > 99 ? "99+" : count}
                        </span>
                      )}
                    </div>
                    {link.label}
                  </Link>
                );
              })}
              <Link
                to="/settings"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition"
              >
                <svg className="w-[18px] h-[18px] text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94 1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                Settings
              </Link>
              <button
                onClick={() => { toggleTheme(); setMenuOpen(false); }}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm hover:bg-gray-100 dark:hover:bg-gray-700 w-full text-left transition"
              >
                {theme === "dark" ? <FiSun size={18} /> : <FiMoon size={18} />}
                {theme === "dark" ? "Light mode" : "Dark mode"}
              </button>
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-coral-500 hover:bg-coral-50 dark:hover:bg-coral-900/20 w-full text-left transition"
              >
                <FiLogOut size={18} />
                Logout
              </button>
            </>
          ) : (
            <>
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition ${
                    isActive(link.to)
                      ? "bg-tide-50 dark:bg-tide-900/20 text-tide-600"
                      : "hover:bg-gray-100 dark:hover:bg-gray-700"
                  }`}
                >
                  <link.icon size={18} />
                  {link.label}
                </Link>
              ))}
              <div className="border-t border-gray-100 dark:border-gray-700 mt-4 pt-4 px-3">
                <Link
                  to="/privacy"
                  onClick={() => setMenuOpen(false)}
                  className="block text-xs text-gray-400 hover:text-tide-600 transition-colors mb-2"
                >
                  Privacy Policy
                </Link>
                <Link
                  to="/terms"
                  onClick={() => setMenuOpen(false)}
                  className="block text-xs text-gray-400 hover:text-tide-600 transition-colors"
                >
                  Terms of Service
                </Link>
              </div>
            </>
          )}
        </div>
      </div>

      {postModalOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/30" onClick={() => setPostModalOpen(false)} />
          <div
            ref={postModalRef}
            className="fixed left-0 right-0 z-50 bg-white dark:bg-zinc-900 shadow-2xl md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:max-w-sm md:rounded-2xl md:border md:border-gray-200 dark:md:border-gray-700 bottom-0 rounded-t-2xl border-t border-gray-100 dark:border-gray-700 animate-slide-up"
          >
            <div className="flex items-center justify-center pt-3 pb-1 md:hidden">
              <div className="w-10 h-1 rounded-full bg-gray-300 dark:bg-gray-600" />
            </div>
            <div className="p-2 pb-20 md:pb-4">
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Create</p>
                <button onClick={() => setPostModalOpen(false)} className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition">
                  <FiX size={18} />
                </button>
              </div>
              <div className="flex flex-col gap-3">
                <button
                  onClick={() => { setPostModalOpen(false); navigate("/waves/new"); }}
                  className="flex items-center gap-4 px-4 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500/10 to-blue-500/10 dark:from-cyan-500/20 dark:to-blue-500/20 border border-cyan-200/30 dark:border-cyan-800/30 text-gray-900 dark:text-white font-semibold hover:opacity-90 transition"
                >
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center">
                    <FiMusic size={18} className="text-white" />
                  </div>
                  <div className="text-left">
                    <p className="text-base font-bold">Wave</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Share a photo, video, or sound</p>
                  </div>
                </button>
                <button
                  onClick={() => { setPostModalOpen(false); navigate("/currents/new"); }}
                  className="flex items-center gap-4 px-4 py-3.5 rounded-xl bg-gradient-to-r from-flow-500/10 to-coral-500/10 dark:from-flow-500/20 dark:to-coral-500/20 border border-flow-200/30 dark:border-flow-800/30 text-gray-900 dark:text-white font-semibold hover:opacity-90 transition"
                >
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-flow-500 to-coral-500 flex items-center justify-center">
                    <FiPlayCircle size={18} className="text-white" />
                  </div>
                  <div className="text-left">
                    <p className="text-base font-bold">Current</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Upload a short video</p>
                  </div>
                </button>
                <button
                  onClick={() => { setPostModalOpen(false); navigate("/posts/new"); }}
                  className="flex items-center gap-4 px-4 py-3.5 rounded-xl bg-gradient-to-r from-tide-500/10 to-flow-500/10 dark:from-tide-500/20 dark:to-flow-500/20 border border-tide-200/30 dark:border-tide-800/30 text-gray-900 dark:text-white font-semibold hover:opacity-90 transition"
                >
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-tide-500 to-flow-500 flex items-center justify-center">
                    <FiEdit size={18} className="text-white" />
                  </div>
                  <div className="text-left">
                    <p className="text-base font-bold">Post</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Write a text post with media</p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      <NotificationToast />
      <CookieConsent />

      <main className={`${location.pathname.startsWith("/chat") ? "pt-0 md:pt-14 h-full overflow-hidden" : location.pathname === "/" || location.pathname.startsWith("/currents") ? "pt-0 h-full overflow-hidden" : "pt-14"} ${location.pathname.startsWith("/currents") ? "bg-black" : ""} ${location.pathname === "/" || location.pathname.startsWith("/waves/") || location.pathname.startsWith("/chat") || location.pathname === "/currents/new" ? "" : isProfileRoute ? "pb-24" : "pb-20 md:pb-0"}`}>
        <Outlet />
      </main>

      {location.pathname !== "/" && !location.pathname.startsWith("/waves/") && !location.pathname.match(/^\/chat\/[^/]+$/) && location.pathname !== "/currents/new" && (
      <nav
        aria-label={isProfileRoute ? "Floating navigation" : "Mobile navigation"}
        className={`fixed inset-x-0 bottom-3 z-50 flex justify-center px-2 pointer-events-none ${isProfileRoute ? "" : "md:hidden"}`}
        style={{ bottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <div className="pointer-events-auto max-w-full flex justify-center">
          <PillNav
            logo={null}
            items={bottomItems}
            activeHref={activeBottomHref}
            itemStyle="pill"
            hoverEffect="glide"
            indicator="pill"
            theme={theme}
            surface="glass"
            size="sm"
            layout="joined"
            collapse="never"
            iconOnly
            highlightColor={isProfileRoute ? "#06b6d4" : "#0d9488"}
            className="pill-nav--mobile-dock"
            onItemClick={(item) => {
              if (item.label === 'Log in') navigate('/login');
            }}
          />
        </div>
      </nav>
      )}

      {location.pathname !== "/" && !location.pathname.startsWith("/chat") && (
      <footer className={`hidden md:block border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-zinc-950 ${isProfileRoute ? "pb-20" : ""}`}>
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-center gap-6 text-xs text-gray-400 dark:text-gray-500">
            <span>&copy; 2026 Vibeflow</span>
            <Link to="/privacy" className="hover:text-tide-600 dark:hover:text-tide-400 transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-tide-600 dark:hover:text-tide-400 transition-colors">Terms of Service</Link>
          </div>
        </div>
      </footer>
      )}
    </div>
  );
}
