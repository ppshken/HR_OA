async function test() {
  try {
    const loginRes = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@system.local',
        password: 'password123'
      })
    });
    const loginData = await loginRes.json();
    const token = loginData.token;
    
    const branchRes = await fetch('http://localhost:5000/api/branches', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const branchData = await branchRes.json();
    console.log("Branches:", JSON.stringify(branchData, null, 2));
    
  } catch (err) {
    console.error(err);
  }
}

test();
