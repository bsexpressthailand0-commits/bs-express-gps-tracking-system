
import React, { useState, useEffect, useMemo } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import TrackingMap from './components/TrackingMap';
import FleetManagement from './components/FleetManagement';
import UserManagement from './components/UserManagement';
import DriverMode from './components/DriverMode';
import GeofenceManager from './components/GeofenceManager';
import AlertsList from './components/AlertsList';
import Login from './components/Login';
import { Vehicle, VehicleStatus, Alert, User, UserRole, Driver, Geofence, DeliveryTask } from './types';
import { Truck, Bell, AlertTriangle, Database } from 'lucide-react';
import { 
  subscribeToVehicles, 
  subscribeToDrivers, 
  subscribeToUsers,
  subscribeToGeofences,
  subscribeToTasks,
  subscribeToAlerts,
  updateVehicleInDB,
  addVehicleToDB,
  deleteVehicleFromDB,
  addDriverToDB,
  updateDriverInDB,
  deleteDriverFromDB,
  updateVehicleLocation,
  addUserToDB,
  updateUserInDB,
  deleteUserFromDB,
  updateUserStatus,
  saveGeofence,
  deleteGeofence,
  updateTaskStatus,
  deleteAlertFromDB
} from './services/firebase';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('thai_fleet_user');
    return saved ? JSON.parse(saved) : null;
  });
  
  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [systemUsers, setSystemUsers] = useState<User[]>([]);
  const [geofences, setGeofences] = useState<Geofence[]>([]);
  const [tasks, setTasks] = useState<DeliveryTask[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [dbError, setDbError] = useState<{title: string, message: string} | null>(null);

  const selectedVehicle = useMemo(() => vehicles.find(v => v.id === selectedVehicleId) || null, [vehicles, selectedVehicleId]);

  const toggleTheme = () => {
    setIsDarkMode(prev => {
      const nm = !prev;
      document.documentElement.classList.toggle('dark', nm);
      localStorage.theme = nm ? 'dark' : 'light';
      return nm;
    });
  };

  useEffect(() => {
    if (currentUser) {
      updateUserStatus(currentUser.id, true);
      if (currentUser.role === UserRole.DRIVER) setActiveTab('driver');
    }
  }, [currentUser]);

  useEffect(() => {
    const unsubV = subscribeToVehicles(setVehicles, (e) => setDbError({title: "Database Error", message: e.message}));
    const unsubD = subscribeToDrivers(setDrivers);
    const unsubU = subscribeToUsers(setSystemUsers);
    const unsubG = subscribeToGeofences(setGeofences);
    const unsubT = subscribeToTasks(setTasks);
    const unsubA = subscribeToAlerts(setAlerts);

    return () => { unsubV(); unsubD(); unsubU(); unsubG(); unsubT(); unsubA(); };
  }, []);

  const handleUpdateVehicle = async (v: Vehicle) => {
    const exists = vehicles.some(item => item.id === v.id);
    exists ? await updateVehicleInDB(v) : await addVehicleToDB(v);
  };

  const handleLogin = (u: User) => {
    setCurrentUser(u);
    localStorage.setItem('thai_fleet_user', JSON.stringify(u));
    updateUserStatus(u.id, true);
  };

  const handleLogout = () => {
    if (currentUser) updateUserStatus(currentUser.id, false);
    setCurrentUser(null);
    localStorage.removeItem('thai_fleet_user');
  };

  if (!currentUser) return <Login onLogin={handleLogin} />;

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-slate-50 dark:bg-slate-950 overflow-hidden text-slate-900 dark:text-slate-100 font-['Anuphan'] transition-colors duration-300">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        userRole={currentUser.role} 
        userName={currentUser.name}
        onLogout={handleLogout}
        isDarkMode={isDarkMode}
        toggleTheme={toggleTheme}
      />
      
      <main className="flex-1 flex flex-col relative overflow-hidden pb-20 lg:pb-0">
        <header className="h-16 lg:h-20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 lg:px-8 flex items-center justify-between shrink-0 sticky top-0 z-20">
          <h2 className="text-sm lg:text-xl font-black uppercase tracking-tight">
            {activeTab}
          </h2>
          <div className="flex items-center gap-4">
             <div className="relative cursor-pointer p-2" onClick={() => setActiveTab('alerts')}>
                <Bell size={20} className="text-slate-400" />
                {alerts.length > 0 && <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white text-[8px] flex items-center justify-center rounded-full font-black">{alerts.length}</span>}
             </div>
             <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-emerald-100 bg-emerald-50 dark:bg-emerald-900/20 dark:border-emerald-900/30">
                <Database size={12} className="text-emerald-600" />
                <span className="text-[10px] font-black uppercase text-emerald-600">Online</span>
             </div>
          </div>
        </header>

        <div className="flex-1 p-4 lg:p-8 overflow-y-auto min-h-0">
          {activeTab === 'dashboard' && <Dashboard vehicles={vehicles} onViewTracking={() => setActiveTab('tracking')} onSelectVehicle={(v) => { setSelectedVehicleId(v.id); setActiveTab('tracking'); }} isDarkMode={isDarkMode} />}
          {activeTab === 'tracking' && <TrackingMap vehicles={vehicles} selectedVehicle={selectedVehicle} onSelectVehicle={(v) => setSelectedVehicleId(v ? v.id : null)} />}
          {activeTab === 'zones' && <GeofenceManager geofences={geofences} onSave={saveGeofence} onDelete={deleteGeofence} />}
          {activeTab === 'fleet' && <FleetManagement vehicles={vehicles} onUpdateVehicle={handleUpdateVehicle} onDeleteVehicle={deleteVehicleFromDB} drivers={drivers} onAddDriver={addDriverToDB} onUpdateDriver={updateDriverInDB} onDeleteDriver={deleteDriverFromDB} users={systemUsers} />}
          {activeTab === 'users' && <UserManagement users={systemUsers} onAddUser={addUserToDB} onUpdateUser={updateUserInDB} onDeleteUser={deleteUserFromDB} />}
          {activeTab === 'driver' && <DriverMode tasks={tasks.filter(t => t.vehicleId === (selectedVehicleId || vehicles[0]?.id))} onUpdateTaskStatus={updateTaskStatus} activeVehicle={selectedVehicle || vehicles[0]} vehicles={vehicles} onSelectVehicle={setSelectedVehicleId} onLocationUpdate={updateVehicleLocation} />}
          {activeTab === 'alerts' && <AlertsList alerts={alerts} onDeleteAlert={deleteAlertFromDB} />}
        </div>
      </main>
    </div>
  );
};

export default App;
