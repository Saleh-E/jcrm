app_name = "jcrm"
app_title = "JCRM"
app_publisher = "Jirsi Technologies"
app_description = "JCRM - World's Best CRM System"
app_email = "info@jirsi.com"
app_license = "AGPLv3"
app_icon_url = "/assets/jcrm/images/logo.svg"
app_icon_title = "JCRM"
app_icon_route = "/jcrm"

# Apps
# ------------------

# required_apps = []
add_to_apps_screen = [
	{
		"name": "jcrm",
		"logo": "/assets/jcrm/images/logo.svg",
		"title": "JCRM",
		"route": "/jcrm",
		"has_permission": "jcrm.api.check_app_permission",
	}
]

export_python_type_annotations = True

# Includes in <head>
# ------------------

# include js, css files in header of desk.html
# app_include_css = "/assets/jcrm/css/jcrm.css"
# app_include_js = "/assets/jcrm/js/jcrm.js"

# include js, css files in header of web template
# web_include_css = "/assets/jcrm/css/jcrm.css"
# web_include_js = "/assets/jcrm/js/jcrm.js"

# include custom scss in every website theme (without file extension ".scss")
# website_theme_scss = "jcrm/public/scss/website"

# include js, css files in header of web form
# webform_include_js = {"doctype": "public/js/doctype.js"}
# webform_include_css = {"doctype": "public/css/doctype.css"}

# include js in page
# page_js = {"page" : "public/js/file.js"}

# include js in doctype views
# doctype_js = {"doctype" : "public/js/doctype.js"}
# doctype_list_js = {"doctype" : "public/js/doctype_list.js"}
# doctype_tree_js = {"doctype" : "public/js/doctype_tree.js"}
# doctype_calendar_js = {"doctype" : "public/js/doctype_calendar.js"}

# Home Pages
# ----------

# application home page (will override Website Settings)
# home_page = "login"

# website user home page (by Role)
# role_home_page = {
# "Role": "home_page"
# }

website_route_rules = [
	{"from_route": "/jcrm/<path:app_path>", "to_route": "jcrm"},
]

# Generators
# ----------

# automatically create page for each record of this doctype
# website_generators = ["Web Page"]

# Jinja
# ----------

# add methods and filters to jinja environment
# jinja = {
# "methods": "jcrm.utils.jinja_methods",
# "filters": "jcrm.utils.jinja_filters"
# }

# Installation
# ------------

before_install = "jcrm.install.before_install"
after_install = "jcrm.install.after_install"

# Uninstallation
# ------------

before_uninstall = "jcrm.uninstall.before_uninstall"
# after_uninstall = "jcrm.uninstall.after_uninstall"

# Integration Setup
# ------------------
# To set up dependencies/integrations with other apps
# Name of the app being installed is passed as an argument

# before_app_install = "jcrm.utils.before_app_install"
# after_app_install = "jcrm.utils.after_app_install"

# Integration Cleanup
# -------------------
# To clean up dependencies/integrations with other apps
# Name of the app being uninstalled is passed as an argument

# before_app_uninstall = "jcrm.utils.before_app_uninstall"
# after_app_uninstall = "jcrm.utils.after_app_uninstall"

# Desk Notifications
# ------------------
# See frappe.core.notifications.get_notification_config

# notification_config = "jcrm.notifications.get_notification_config"

# Permissions
# -----------
# Permissions evaluated in scripted ways

# permission_query_conditions = {
# "Event": "frappe.desk.doctype.event.event.get_permission_query_conditions",
# }
#
# has_permission = {
# "Event": "frappe.desk.doctype.event.event.has_permission",
# }

# DocType Class
# ---------------
# Override standard doctype classes

override_doctype_class = {
	"Contact": "jcrm.overrides.contact.CustomContact",
	"Email Template": "jcrm.overrides.email_template.CustomEmailTemplate",
}

# Document Events
# ---------------
# Hook on document methods and events

doc_events = {
	"Contact": {
		"validate": ["jcrm.api.contact.validate"],
	},
	"ToDo": {
		"after_insert": ["jcrm.api.todo.after_insert"],
		"on_update": ["jcrm.api.todo.on_update"],
	},
	"Comment": {
		"on_update": ["jcrm.api.comment.on_update"],
	},
	"WhatsApp Message": {
		"validate": ["jcrm.api.whatsapp.validate"],
		"on_update": ["jcrm.api.whatsapp.on_update"],
	},
	"CRM Deal": {
		"on_update": [
			"jcrm.jcrm.doctype.erpnext_crm_settings.erpnext_crm_settings.create_customer_in_erpnext"
		],
	},
	"User": {
		"before_validate": ["jcrm.api.demo.validate_user"],
		"validate_reset_password": ["jcrm.api.demo.validate_reset_password"],
	},
}

# Scheduled Tasks
# ---------------

scheduler_events = {
	"all": ["jcrm.api.event.trigger_offset_event_notifications"],
	"hourly": ["jcrm.api.event.trigger_hourly_event_notifications"],
	"daily": ["jcrm.api.event.trigger_daily_event_notifications"],
	"weekly": ["jcrm.api.event.trigger_weekly_event_notifications"],
	"daily_long": ["jcrm.jcrm.background_sync.sync_leads_from_sources_daily"],
	"hourly_long": ["jcrm.jcrm.background_sync.sync_leads_from_sources_hourly"],
	"monthly_long": ["jcrm.jcrm.background_sync.sync_leads_from_sources_monthly"],
	"cron": {
		"*/5 * * * *": ["jcrm.jcrm.background_sync.sync_leads_from_sources_5_minutes"],
		"*/10 * * * *": ["jcrm.jcrm.background_sync.sync_leads_from_sources_10_minutes"],
		"*/15 * * * *": ["jcrm.jcrm.background_sync.sync_leads_from_sources_15_minutes"],
	},
}

# Testing
# -------

# before_tests = "jcrm.install.before_tests"

# Overriding Methods
# ------------------------------
#
# override_whitelisted_methods = {
# "frappe.desk.doctype.event.event.get_events": "jcrm.event.get_events"
# }
#
# each overriding function accepts a `data` argument;
# generated from the base implementation of the doctype dashboard,
# along with any modifications made in other Frappe apps
# override_doctype_dashboards = {
# "Task": "jcrm.task.get_dashboard_data"
# }

# exempt linked doctypes from being automatically cancelled
#
# auto_cancel_exempted_doctypes = ["Auto Repeat"]

# Ignore links to specified DocTypes when deleting documents
# -----------------------------------------------------------

ignore_links_on_delete = ["Failed Lead Sync Log"]

# Request Events
# ----------------
# before_request = ["jcrm.utils.before_request"]
# after_request = ["jcrm.utils.after_request"]

# Job Events
# ----------
# before_job = ["jcrm.utils.before_job"]
# after_job = ["jcrm.utils.after_job"]

# User Data Protection
# --------------------

# user_data_fields = [
# {
# "doctype": "{doctype_1}",
# "filter_by": "{filter_by}",
# "redact_fields": ["{field_1}", "{field_2}"],
# "partial": 1,
# },
# {
# "doctype": "{doctype_2}",
# "filter_by": "{filter_by}",
# "partial": 1,
# },
# {
# "doctype": "{doctype_3}",
# "strict": False,
# },
# {
# "doctype": "{doctype_4}"
# }
# ]

# Authentication and authorization
# --------------------------------

# auth_hooks = [
# "jcrm.auth.validate"
# ]

after_migrate = ["jcrm.jcrm.doctype.fcrm_settings.fcrm_settings.after_migrate"]

standard_dropdown_items = [
	{
		"name1": "app_selector",
		"label": "Apps",
		"type": "Route",
		"route": "#",
		"is_standard": 1,
	},
	{
		"name1": "toggle_theme",
		"label": "Toggle theme",
		"type": "Route",
		"icon": "moon",
		"route": "#",
		"is_standard": 1,
	},
	{
		"name1": "settings",
		"label": "Settings",
		"type": "Route",
		"icon": "settings",
		"route": "#",
		"is_standard": 1,
	},
	{
		"name1": "login_to_fc",
		"label": "Login to Frappe Cloud",
		"type": "Route",
		"route": "#",
		"is_standard": 1,
	},
	{
		"name1": "about",
		"label": "About",
		"type": "Route",
		"icon": "info",
		"route": "#",
		"is_standard": 1,
	},
	{
		"name1": "separator",
		"label": "",
		"type": "Separator",
		"is_standard": 1,
	},
	{
		"name1": "logout",
		"label": "Log out",
		"type": "Route",
		"icon": "log-out",
		"route": "#",
		"is_standard": 1,
	},
]
