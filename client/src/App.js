import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  Typography,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Collapse
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AppsIcon from '@mui/icons-material/Apps';
import FolderIcon from '@mui/icons-material/Folder';
import HistoryIcon from '@mui/icons-material/History';
import StarIcon from '@mui/icons-material/Star';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import CloudIcon from '@mui/icons-material/Cloud';
import ExtensionIcon from '@mui/icons-material/Extension';

import ToolsPage from './components/ToolsPage';
import BIDSAppsPage from './components/BIDSAppsPage';
import NiwrapPage from './components/NiwrapPage';
import NiwrapToolPage from './components/NiwrapToolPage';
import DatasetsPage from './components/DatasetsPage';
import HistoryPage from './components/HistoryPage';
import FavoritesPage from './components/FavoritesPage';
import ToolDetailPage from './components/ToolDetailPage';
import ExecutionPage from './components/ExecutionPage';

const drawerWidth = 220;

function Navigation() {
  const navigate = useNavigate();
  const location = useLocation();
  const [toolsOpen, setToolsOpen] = useState(true);

  return (
    <Box sx={{ overflow: 'auto' }}>
      <Toolbar>
        <Typography variant="h6" noWrap>
          Boutiques UI
        </Typography>
      </Toolbar>
      <Divider />
      <List>
        {/* Tools submenu */}
        <ListItem disablePadding>
          <ListItemButton onClick={() => setToolsOpen(!toolsOpen)}>
            <ListItemIcon><SearchIcon /></ListItemIcon>
            <ListItemText primary="Tools" />
            {toolsOpen ? <ExpandLess /> : <ExpandMore />}
          </ListItemButton>
        </ListItem>
        <Collapse in={toolsOpen} timeout="auto" unmountOnExit>
          <List component="div" disablePadding>
            <ListItemButton
              sx={{ pl: 4 }}
              selected={location.pathname === '/'}
              onClick={() => navigate('/')}
            >
              <ListItemIcon><CloudIcon fontSize="small" /></ListItemIcon>
              <ListItemText primary="Zenodo" primaryTypographyProps={{ variant: 'body2' }} />
            </ListItemButton>
            <ListItemButton
              sx={{ pl: 4 }}
              selected={location.pathname === '/niwrap' || location.pathname.startsWith('/niwrap/')}
              onClick={() => navigate('/niwrap')}
            >
              <ListItemIcon><ExtensionIcon fontSize="small" /></ListItemIcon>
              <ListItemText primary="NiWrap" primaryTypographyProps={{ variant: 'body2' }} />
            </ListItemButton>
          </List>
        </Collapse>

        <ListItem disablePadding>
          <ListItemButton
            selected={location.pathname === '/bids-apps'}
            onClick={() => navigate('/bids-apps')}
          >
            <ListItemIcon><AppsIcon /></ListItemIcon>
            <ListItemText primary="BIDS Apps" />
          </ListItemButton>
        </ListItem>

        <ListItem disablePadding>
          <ListItemButton
            selected={location.pathname === '/datasets'}
            onClick={() => navigate('/datasets')}
          >
            <ListItemIcon><FolderIcon /></ListItemIcon>
            <ListItemText primary="Datasets" />
          </ListItemButton>
        </ListItem>

        <ListItem disablePadding>
          <ListItemButton
            selected={location.pathname === '/favorites'}
            onClick={() => navigate('/favorites')}
          >
            <ListItemIcon><StarIcon /></ListItemIcon>
            <ListItemText primary="Favorites" />
          </ListItemButton>
        </ListItem>

        <ListItem disablePadding>
          <ListItemButton
            selected={location.pathname === '/history'}
            onClick={() => navigate('/history')}
          >
            <ListItemIcon><HistoryIcon /></ListItemIcon>
            <ListItemText primary="History" />
          </ListItemButton>
        </ListItem>
      </List>
    </Box>
  );
}

function AppContent() {
  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar
        position="fixed"
        sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}
      >
        <Toolbar>
          <Typography variant="h6" noWrap component="div">
            Boutiques UI - Neuroimaging Tool Interface
          </Typography>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            boxSizing: 'border-box'
          }
        }}
      >
        <Navigation />
      </Drawer>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          mt: 8,
          minHeight: 'calc(100vh - 64px)',
          backgroundColor: 'background.default'
        }}
      >
        <Routes>
          <Route path="/" element={<ToolsPage />} />
          <Route path="/niwrap" element={<NiwrapPage />} />
          <Route path="/niwrap/:id" element={<NiwrapToolPage />} />
          <Route path="/bids-apps" element={<BIDSAppsPage />} />
          <Route path="/datasets" element={<DatasetsPage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/tool/:id" element={<ToolDetailPage />} />
          <Route path="/execution/:id" element={<ExecutionPage />} />
        </Routes>
      </Box>
    </Box>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
