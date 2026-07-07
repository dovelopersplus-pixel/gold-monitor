import streamlit as st
import streamlit.components.v1 as components

# Set Streamlit page config to wide mode
st.set_page_config(layout="wide", page_title="Gold Order Flow", page_icon="🪙")

# Hide Streamlit default menus and padding for a cleaner look
hide_st_style = """
            <style>
            #MainMenu {visibility: hidden;}
            header {visibility: hidden;}
            footer {visibility: hidden;}
            .block-container {
                padding-top: 0rem;
                padding-bottom: 0rem;
                padding-left: 0rem;
                padding-right: 0rem;
            }
            </style>
            """
st.markdown(hide_st_style, unsafe_allow_html=True)

# Read the HTML, CSS, and JS files
with open("styles.css", "r", encoding="utf-8") as f:
    css = f.read()

with open("script.js", "r", encoding="utf-8") as f:
    js = f.read()

with open("index.html", "r", encoding="utf-8") as f:
    html_content = f.read()

# Replace the external links in index.html with inline CSS and JS so Streamlit's iframe can load them
html_content = html_content.replace('<link rel="stylesheet" href="styles.css">', f"<style>{css}</style>")
html_content = html_content.replace('<script src="script.js"></script>', f"<script>{js}</script>")

# Render the dashboard inside Streamlit
components.html(html_content, height=900, scrolling=True)
