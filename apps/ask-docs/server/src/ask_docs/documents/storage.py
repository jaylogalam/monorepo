from typing import Protocol

import boto3
from fastapi import Depends

from ask_docs.core.config import Settings, get_settings


class StorageClient(Protocol):
    def presigned_get_url(self, storage_key: str) -> str: ...


class S3StorageClient:
    def __init__(self, settings: Settings) -> None:
        self._bucket = settings.s3_bucket
        self._ttl = settings.s3_presign_ttl_seconds
        self._s3 = boto3.client(
            "s3",
            endpoint_url=settings.s3_endpoint_url or None,
            aws_access_key_id=settings.s3_access_key_id,
            aws_secret_access_key=settings.s3_secret_access_key,
            region_name=settings.s3_region,
        )

    def presigned_get_url(self, storage_key: str) -> str:
        url: str = self._s3.generate_presigned_url(
            "get_object",
            Params={"Bucket": self._bucket, "Key": storage_key},
            ExpiresIn=self._ttl,
        )
        return url


def get_storage_client(settings: Settings = Depends(get_settings)) -> StorageClient | None:
    if not (settings.s3_bucket and settings.s3_access_key_id and settings.s3_secret_access_key):
        return None
    return S3StorageClient(settings)
