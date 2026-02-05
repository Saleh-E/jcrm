"""
JCRM Deals API
World-class deal management with inline editing support
"""
import frappe
from frappe import _
from frappe.utils import now_datetime, getdate, flt


@frappe.whitelist()
def get_deals(
    filters=None,
    page=1,
    page_size=20,
    sort_field="modified",
    sort_order="desc",
    search=None
):
    """
    Get paginated deals with filters and search
    """
    import json
    
    if isinstance(filters, str):
        filters = json.loads(filters) if filters else {}
    else:
        filters = filters or {}
    
    page = int(page)
    page_size = int(page_size)
    
    # Build filter conditions
    conditions = []
    values = {}
    
    # Status filter
    if filters.get("status"):
        conditions.append("status = %(status)s")
        values["status"] = filters["status"]
    
    # Owner filter
    if filters.get("deal_owner"):
        conditions.append("deal_owner = %(deal_owner)s")
        values["deal_owner"] = filters["deal_owner"]
    
    # Organization filter
    if filters.get("organization"):
        conditions.append("organization = %(organization)s")
        values["organization"] = filters["organization"]
    
    # Search filter
    if search:
        conditions.append("""
            (organization LIKE %(search)s 
            OR organization_name LIKE %(search)s 
            OR lead_name LIKE %(search)s
            OR email LIKE %(search)s)
        """)
        values["search"] = f"%{search}%"
    
    where_clause = " AND ".join(conditions) if conditions else "1=1"
    
    # Validate sort field
    allowed_sort_fields = [
        "modified", "creation", "organization", "deal_value", 
        "status", "probability", "expected_closure_date"
    ]
    if sort_field not in allowed_sort_fields:
        sort_field = "modified"
    
    sort_order = "DESC" if sort_order.lower() == "desc" else "ASC"
    
    # Get total count
    total = frappe.db.sql(f"""
        SELECT COUNT(*) FROM `tabCRM Deal`
        WHERE {where_clause}
    """, values)[0][0]
    
    # Calculate pagination
    offset = (page - 1) * page_size
    total_pages = (total + page_size - 1) // page_size
    
    # Get deals
    deals = frappe.db.sql(f"""
        SELECT 
            name,
            organization,
            organization_name,
            deal_value,
            expected_deal_value,
            status,
            probability,
            deal_owner,
            expected_closure_date,
            closed_date,
            lead,
            lead_name,
            email,
            mobile_no,
            source,
            next_step,
            creation,
            modified
        FROM `tabCRM Deal`
        WHERE {where_clause}
        ORDER BY {sort_field} {sort_order}
        LIMIT %(page_size)s OFFSET %(offset)s
    """, {**values, "page_size": page_size, "offset": offset}, as_dict=True)
    
    # Get options for inline editing
    statuses = frappe.get_all("CRM Deal Status", pluck="name")
    owners = frappe.get_all("User", filters={"enabled": 1}, pluck="name")
    organizations = frappe.get_all("CRM Organization", pluck="name", limit=100)
    
    return {
        "deals": deals,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
        "options": {
            "statuses": statuses,
            "owners": owners,
            "organizations": organizations
        }
    }


@frappe.whitelist()
def update_deal_field(name, field, value):
    """
    Update a single field on a deal (inline editing)
    """
    # Allowed fields for inline editing
    allowed_fields = [
        "organization", "organization_name", "deal_value",
        "expected_deal_value", "status", "probability",
        "deal_owner", "expected_closure_date", "next_step",
        "email", "mobile_no"
    ]
    
    if field not in allowed_fields:
        frappe.throw(_("Field {0} cannot be edited inline").format(field))
    
    if not frappe.db.exists("CRM Deal", name):
        frappe.throw(_("Deal {0} not found").format(name))
    
    # Handle numeric fields
    if field in ["deal_value", "expected_deal_value", "probability"]:
        value = flt(value)
    
    # Update the field
    frappe.db.set_value("CRM Deal", name, field, value)
    
    # Get updated document
    doc = frappe.get_doc("CRM Deal", name)
    
    return {
        "success": True,
        "name": name,
        "field": field,
        "value": value,
        "modified": doc.modified
    }


@frappe.whitelist()
def delete_deals(names):
    """
    Bulk delete deals
    """
    import json
    
    if isinstance(names, str):
        names = json.loads(names)
    
    deleted = 0
    for name in names:
        if frappe.db.exists("CRM Deal", name):
            frappe.delete_doc("CRM Deal", name, force=True)
            deleted += 1
    
    return {
        "success": True,
        "deleted": deleted
    }


@frappe.whitelist()
def get_deal(name):
    """
    Get a single deal with full details
    """
    if not frappe.db.exists("CRM Deal", name):
        frappe.throw(_("Deal {0} not found").format(name))
    
    doc = frappe.get_doc("CRM Deal", name)
    return doc.as_dict()


@frappe.whitelist()
def create_deal(data):
    """
    Create a new deal
    """
    import json
    
    if isinstance(data, str):
        data = json.loads(data)
    
    doc = frappe.get_doc({
        "doctype": "CRM Deal",
        **data
    })
    doc.insert()
    
    return doc.as_dict()
