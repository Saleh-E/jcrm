# Leads page context
import frappe
from jcrm.www.jcrm import get_context as get_jcrm_context

print("!!!! MODULE LOADED: leads.py !!!!")
no_cache = 1


def get_context():
    context = get_jcrm_context()
    # Ensure csrf_token is in boot and at top level
    context.csrf_token = frappe.sessions.get_csrf_token()
    if "boot" not in context:
        context.boot = {}
    context.boot["csrf_token"] = context.csrf_token
    print(f"DEBUG leads.py: csrf_token = {context.csrf_token}")
    return context
