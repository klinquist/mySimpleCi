import React, { useState } from 'react';
import { Box } from 'ink';
import { MainMenu } from './screens/MainMenu.jsx';
import { SetupToken } from './screens/SetupToken.jsx';
import { SetupWorkDir } from './screens/SetupWorkDir.jsx';
import { AppList } from './screens/AppList.jsx';
import { AddEditApp } from './screens/AddEditApp.jsx';
import { Settings } from './screens/Settings.jsx';
import { ExitScreen } from './screens/ExitScreen.jsx';

export function App({ onExit }) {
  const [screen, setScreen] = useState('menu');
  const [editingApp, setEditingApp] = useState(null);

  const handleMenuSelect = (option) => {
    setScreen(option);
  };

  const goToMenu = () => {
    setScreen('menu');
    setEditingApp(null);
  };

  const goToApps = () => {
    setScreen('apps');
    setEditingApp(null);
  };

  const handleAddApp = () => {
    setEditingApp(null);
    setScreen('addapp');
  };

  const handleEditApp = (appName) => {
    setEditingApp(appName);
    setScreen('addapp');
  };

  return (
    <Box flexDirection="column" padding={1}>
      {screen === 'menu' && <MainMenu onSelect={handleMenuSelect} />}
      {screen === 'token' && <SetupToken onBack={goToMenu} />}
      {screen === 'workdir' && <SetupWorkDir onBack={goToMenu} />}
      {screen === 'apps' && (
        <AppList
          onBack={goToMenu}
          onAddApp={handleAddApp}
          onEditApp={handleEditApp}
        />
      )}
      {screen === 'addapp' && (
        <AddEditApp appName={editingApp} onBack={goToApps} />
      )}
      {screen === 'settings' && <Settings onBack={goToMenu} />}
      {screen === 'exit' && <ExitScreen onBack={goToMenu} onExit={onExit} />}
    </Box>
  );
}
