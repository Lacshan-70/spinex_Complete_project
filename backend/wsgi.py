"""WSGI entry for gunicorn: gunicorn wsgi:app"""
from spinex_app import create_app

app = create_app()
