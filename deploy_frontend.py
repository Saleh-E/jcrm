import os
import shutil
import glob

# Paths relative to frappe-bench
APP_PATH = "apps/jcrm"
FRONTEND_OUT = os.path.join(APP_PATH, "frontend/out")
PUBLIC_FRONTEND = os.path.join(APP_PATH, "jcrm/public/frontend")
WWW_DIR = os.path.join(APP_PATH, "jcrm/www")

# Boot script template - the boot dict includes csrf_token
BOOT_SCRIPT = """
    <script>
        {% for key in boot %}
        window["{{ key }}"] = {{ boot[key] | tojson }};
        {% endfor %}
        window.frappe = { csrf_token: window.csrf_token };
        window.frappe_boot = window;
    </script>
    """

def inject_boot_script(content):
    """Inject boot script before </head> if not already present"""
    # Check if boot script is already present
    if "{% for key in boot %}" in content:
        # Already has boot script, but might be outdated - replace it
        import re
        # Remove old script blocks that have jinja boot loop
        content = re.sub(r'<script>\s*(?:window\.csrf_token[^}]*}[^<]*)?{%\s*for\s+key\s+in\s+boot\s*%}.*?{%\s*endfor\s*%}[^<]*</script>', '', content, flags=re.DOTALL)
    
    if "</head>" in content:
        content = content.replace("</head>", f"{BOOT_SCRIPT}</head>")
        return True, content
    return False, content

def deploy():
    print(f"Deploying from {FRONTEND_OUT} to {PUBLIC_FRONTEND}...")
    
    # 1. Clean public/frontend
    if os.path.exists(PUBLIC_FRONTEND):
        shutil.rmtree(PUBLIC_FRONTEND)
    shutil.copytree(FRONTEND_OUT, PUBLIC_FRONTEND)
    print("Assets copied.")

    # 2. Update main jcrm.html from index.html
    src_html = os.path.join(FRONTEND_OUT, "index.html")
    with open(src_html, "r") as f:
        content = f.read()

    success, content = inject_boot_script(content)
    if success:
        print("Injected boot script into jcrm.html")
    
    with open(os.path.join(WWW_DIR, "jcrm.html"), "w") as f:
        f.write(content)
    print(f"Updated jcrm.html")

    # 3. Update all route-specific HTML files in www/jcrm/
    route_html_files = glob.glob(os.path.join(WWW_DIR, "jcrm", "*.html"))
    for html_file in route_html_files:
        filename = os.path.basename(html_file)
        with open(html_file, "r") as f:
            route_content = f.read()
        
        success, route_content = inject_boot_script(route_content)
        if success:
            with open(html_file, "w") as f:
                f.write(route_content)
            print(f"Updated {filename}")
        else:
            print(f"Warning: Could not inject boot script into {filename}")

    print("Deployment complete.")

if __name__ == "__main__":
    deploy()

