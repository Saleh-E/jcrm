
import frappe
import json

@frappe.whitelist()
def debug_doctype_meta(doctype):
    try:
        # Try finding the doc first to ensure it exists
        if not frappe.db.exists("DocType", doctype):
            return {"error": f"DocType {doctype} does not exist"}

        data = frappe.desk.form.load.getdoctype(doctype, with_parent=1)
        
        response_info = {
            "type": str(type(data)),
            "is_truthy": bool(data),
            "value_preview": str(data)[:500] if data else "None"
        }

        if isinstance(data, dict):
            response_info["keys"] = list(data.keys())
            if "docs" in data:
                response_info["docs_type"] = str(type(data["docs"]))
                response_info["docs_len"] = len(data["docs"])
        elif isinstance(data, list):
            response_info["list_len"] = len(data)
            if len(data) > 0:
                response_info["first_item_type"] = str(type(data[0]))
        
        return response_info
        
    except Exception as e:
        frappe.log_error(f"Debug Meta Error: {str(e)}")
        return {"error": str(e), "traceback": frappe.get_traceback()}
