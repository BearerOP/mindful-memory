// Quick utility to test backend connectivity
const API_BASE_URL = 'https://collenchymatous-trena-unfoolishly.ngrok-free.app';

export async function testBackendConnection(): Promise<{
  success: boolean;
  url: string;
  message: string;
  latency?: number;
}> {
  const startTime = Date.now();
  
  try {
    // Try a simple GET request to check if backend is reachable
    const response = await fetch(`${API_BASE_URL}/v1/content`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    const latency = Date.now() - startTime;
    
    // Even if unauthorized, if we get a response, the backend is reachable
    if (response.status === 401 || response.status === 403) {
      return {
        success: true,
        url: API_BASE_URL,
        message: `Backend reachable! Got ${response.status} (expected without auth token)`,
        latency,
      };
    }
    
    if (response.ok) {
      return {
        success: true,
        url: API_BASE_URL,
        message: 'Backend connected successfully!',
        latency,
      };
    }
    
    return {
      success: true,
      url: API_BASE_URL,
      message: `Backend responded with status ${response.status}`,
      latency,
    };
  } catch (error) {
    return {
      success: false,
      url: API_BASE_URL,
      message: error instanceof Error ? error.message : 'Failed to connect to backend',
    };
  }
}

// Export for use in browser console
if (typeof window !== 'undefined') {
  (window as any).testBackendConnection = testBackendConnection;
}
