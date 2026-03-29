from django.urls import path
from .views import ComplaintListCreateView, ComplaintDetailView

urlpatterns = [
    path('', ComplaintListCreateView.as_view(), name='complaint-list-create'),
    path('<uuid:pk>/', ComplaintDetailView.as_view(), name='complaint-detail'),
]
