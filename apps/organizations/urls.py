from django.urls import path
from .views import OrganizationDetailView, DepartmentListView, OrgStatsView, OrganizationCreateView, OrganizationListView

urlpatterns = [
    path('', OrganizationDetailView.as_view(), name='org-detail'),
    path('list/', OrganizationListView.as_view(), name='org-list'),
    path('register/', OrganizationCreateView.as_view(), name='org-register'),
    path('departments/', DepartmentListView.as_view(), name='dept-list'),
    path('stats/', OrgStatsView.as_view(), name='org-stats'),
]
