import React, { useEffect, useRef, useState } from 'react';
import { Box, Typography, CircularProgress, Alert } from '@mui/material';
import { Niivue } from '@niivue/niivue';

function NiftiViewer({ url }) {
  const canvasRef = useRef(null);
  const nvRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!url) return;

    const initializeAndLoad = async () => {
      setLoading(true);
      setError(null);

      // Wait for canvas to be available with retry mechanism
      let retries = 0;
      const maxRetries = 20;

      while (!canvasRef.current && retries < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, 50));
        retries++;
      }

      if (!canvasRef.current) {
        setError('Canvas element not available');
        setLoading(false);
        return;
      }

      // Check WebGL2 support
      const gl = canvasRef.current.getContext('webgl2');
      if (!gl) {
        setError('WebGL2 is required but not supported by your browser');
        setLoading(false);
        return;
      }

      try {
        // Clean up previous instance
        if (nvRef.current) {
          nvRef.current = null;
        }

        nvRef.current = new Niivue({
          isResizeCanvas: true,
          backColor: [0.2, 0.2, 0.2, 1],
        });

        await nvRef.current.attachToCanvas(canvasRef.current);

        const volumeList = [{
          url,
          colormap: 'gray',
          opacity: 1.0,
          visible: true,
        }];

        await nvRef.current.loadVolumes(volumeList);
        nvRef.current.updateGLVolume();

        setLoading(false);
      } catch (err) {
        console.error('NiiVue error:', err);
        setError(err.message || 'Failed to load NIfTI file');
        setLoading(false);
      }
    };

    initializeAndLoad();

    return () => {
      if (nvRef.current) {
        nvRef.current = null;
      }
    };
  }, [url]);

  return (
    <Box sx={{ position: 'relative', width: '100%' }}>
      {loading && (
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            mb: 2
          }}
        >
          <CircularProgress size={24} sx={{ mr: 1 }} />
          <Typography variant="body2">Loading...</Typography>
        </Box>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Box
        sx={{
          border: '1px solid #ccc',
          borderRadius: 1,
          overflow: 'hidden',
          width: '100%',
          height: '500px',
          position: 'relative',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <canvas
          ref={canvasRef}
          width={800}
          height={500}
          style={{
            display: 'block',
            maxWidth: '100%',
            maxHeight: '100%',
            backgroundColor: '#333',
            objectFit: 'contain'
          }}
        />
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
        Use mouse to navigate: Left click + drag to rotate, scroll to zoom, right click + drag to pan
      </Typography>
    </Box>
  );
}

export default NiftiViewer;
