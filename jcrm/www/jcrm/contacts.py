# Contacts page context
import frappe
from jcrm.www.jcrm import get_context as get_jcrm_context

no_cache = 1


def get_context():
    return get_jcrm_context()
