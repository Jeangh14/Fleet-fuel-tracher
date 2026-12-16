
import json
from types import SimpleNamespace
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

from django.conf import settings
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed


class SupabaseAuthentication(BaseAuthentication):

    def authenticate(self, request):
        auth_header = request.headers.get("Authorization", "")

        if not auth_header:
            return None

        parts = auth_header.split()

        if len(parts) != 2 or parts[0].lower() != "bearer":
            raise AuthenticationFailed("Invalid authorization header.")

        token = parts[1]

        supabase_url = settings.SUPABASE_URL
        supabase_key = settings.SUPABASE_ANON_KEY

        if not supabase_url or not supabase_key:
            raise AuthenticationFailed(
                "Supabase authentication is not configured."
            )

        url = f"{supabase_url.rstrip('/')}/auth/v1/user"

        api_request = Request(
            url,
            headers={
                "Authorization": f"Bearer {token}",
                "apikey": supabase_key,
            },
            method="GET",
        )

        try:
            with urlopen(api_request, timeout=10) as response:
                user_data = json.loads(response.read().decode("utf-8"))

        except HTTPError:
            raise AuthenticationFailed("Invalid or expired access token.")

        except (URLError, TimeoutError):
            raise AuthenticationFailed(
                "Could not verify your Supabase session."
            )

        except (ValueError, KeyError):
            raise AuthenticationFailed("Invalid Supabase response.")

        if not user_data.get("id"):
            raise AuthenticationFailed("Invalid Supabase user.")

        user = SimpleNamespace(
            id=user_data["id"],
            email=user_data.get("email"),
            is_authenticated=True,
            is_anonymous=False,
        )

        return user, token
