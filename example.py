import datetime

import streamlit as st
from streamlit_jp_date_input import jp_date_input

col1, col2 = st.columns(2)
with col1:
    st.subheader("jp_date_input (カスタム)")
    jp_date = jp_date_input(
        "日付を選択",
        min_value=datetime.date(2020, 1, 1),
        max_value=datetime.date(2030, 12, 31),
    )
    st.write("選択日:", jp_date)

with col2:
    st.subheader("st.date_input (標準)")
    std_date = st.date_input(
        "日付を選択",
        min_value=datetime.date(2020, 1, 1),
        max_value=datetime.date(2030, 12, 31),
    )
    st.write("選択日:", std_date)

with st.sidebar:
    st.subheader("サイドバー比較")
    sidebar_jp = jp_date_input(
        "jp_date_input",
        min_value=datetime.date(2020, 1, 1),
        max_value=datetime.date(2030, 12, 31),
        key="sidebar_jp",
    )
    st.write("選択日:", sidebar_jp)
    st.divider()
    st.subheader("st.date_input (標準)")
    sidebar_std = st.date_input(
        "標準",
        min_value=datetime.date(2020, 1, 1),
        max_value=datetime.date(2030, 12, 31),
        key="sidebar_std",
    )
    st.write("選択日:", sidebar_std)
