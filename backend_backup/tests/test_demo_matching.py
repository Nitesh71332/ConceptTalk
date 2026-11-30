"""Regression tests for demo-mode keyword matching."""

from app.llm.demo_provider import _has


def test_short_keyword_does_not_match_inside_another_word():
    assert not _has("the device was called a fan", "led")
    assert not _has("this is fantastic", "fan")


def test_sorted_does_not_match_unsorted():
    assert not _has("the array is unsorted", "sorted")
    assert _has("the array is sorted", "sorted")
