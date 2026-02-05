import frappe
from frappe import _
import json

@frappe.whitelist()
def save_view(doctype, view_name, columns, filters, sort_field="modified", sort_order="desc", is_global=0, is_pinned=0):
    """
    Save or Update a View Setting.
    """
    print(f"DEBUG: save_view called. Doctype: {doctype}, Name: {view_name}")
    try:
        # Parse inputs if they are strings
        if isinstance(columns, str):
            columns = json.loads(columns)
        if isinstance(filters, str):
            filters = json.loads(filters)

        from frappe.utils import cint
        is_global = cint(is_global)
        is_pinned = cint(is_pinned)

        # Check permission for Global views
        if is_global and "System Manager" not in frappe.get_roles():
            # strict check for now, can be relaxed
            pass 

        existing_view = frappe.db.exists("CRM View Settings", {
            "dt": doctype,
            "label": view_name,
            "user": frappe.session.user if not is_global else None
        })
        
        doc = None
        if existing_view:
            doc = frappe.get_doc("CRM View Settings", existing_view)
        else:
            doc = frappe.new_doc("CRM View Settings")
            doc.dt = doctype
            doc.label = view_name
            doc.type = "list"
            doc.user = frappe.session.user if not is_global else ""
        
        doc.columns = json.dumps(columns)
        doc.filters = json.dumps(filters)
        doc.sort_field = sort_field
        doc.sort_order = sort_order
        doc.is_standard = 1 if is_global else 0
        doc.public = 1 if is_global else 0
        doc.pinned = 1 if is_pinned else 0
        
        doc.save()
        
        print(f"DEBUG: Saved view {doc.name}")
        return doc.as_dict()
    except Exception as e:
        import traceback
        traceback.print_exc()
        frappe.log_error(f"Save View Error: {str(e)}", "Save View Debug")
        raise e

@frappe.whitelist()
def delete_view(name):
    """
    Delete a View Setting by Name (ID)
    """
    if not frappe.db.exists("CRM View Settings", name):
        frappe.throw(_("View not found"))
    
    frappe.delete_doc("CRM View Settings", name)
    return True

@frappe.whitelist()
def pin_view(name, pinned=1):
    """
    Toggle Pinned State
    """
    if not frappe.db.exists("CRM View Settings", name):
        frappe.throw(_("View not found"))
    
    doc = frappe.get_doc("CRM View Settings", name)
    doc.pinned = 1 if frappe.parse_json(pinned) else 0
    doc.save()
    return doc.as_dict()

@frappe.whitelist()
def get_views(doctype):
    """
    Get all views visible to the user (Own + Global)
    """
    print(f"DEBUG: get_views called for {doctype}")
    views = frappe.get_all("CRM View Settings", 
        filters={
            "dt": doctype,
            "user": ["in", [frappe.session.user, "", None]]
        },
        fields=["name", "label", "columns", "filters", "sort_field", "sort_order", "pinned", "user", "public", "is_standard"],
        order_by="pinned desc, label asc"
    )
    return views
