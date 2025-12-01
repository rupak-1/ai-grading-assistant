# 🚀 How to Start the Backend Server

## ✅ Correct Way (Using Virtual Environment)

```bash
cd backend
source venv/bin/activate
python run.py
```

**OR** use the startup script:
```bash
cd backend
./start_server.sh
```

## ❌ Common Error

If you see this error:
```
ImportError: dlopen(.../pydantic_core/_pydantic_core.cpython-311-darwin.so, 0x0002): 
mach-o file, but is an incompatible architecture (have 'arm64', need 'x86_64')
```

**This means you're using the wrong Python!**

### Solution:
1. **Always activate the virtual environment first:**
   ```bash
   source venv/bin/activate
   ```

2. **Verify you're using the correct Python:**
   ```bash
   which python
   # Should show: .../backend/venv/bin/python
   
   python --version
   # Should show: Python 3.13.7
   ```

3. **Then start the server:**
   ```bash
   python run.py
   ```

## 🔍 Troubleshooting

### Check if venv is activated:
```bash
# If you see (venv) in your prompt, you're good!
(venv) samadhi@burg backend %
```

### If venv is not activated:
```bash
# The prompt won't show (venv)
samadhi@burg backend %
# Run: source venv/bin/activate
```

### Verify Python architecture:
```bash
python -c "import platform; print(platform.machine())"
# Should show: arm64 (for Apple Silicon)
```

## 📝 Quick Test

After starting the server, test it:
```bash
curl http://localhost:8000/api/health
```

Should return:
```json
{"status":"healthy","service":"Intelligent Grading Assistant API"}
```

---

**Remember:** Always activate the virtual environment before running the server! 🎯
