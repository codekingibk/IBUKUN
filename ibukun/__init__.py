"""
IBUKUN - Autonomous AI Agent Platform
An exact functional clone of Hermes Agent with additional providers.
MIT License
"""

__version__ = "1.0.0"
__author__ = "IBUKUN Contributors"
__license__ = "MIT"

from ibukun.agent.core import Agent
from ibukun.utils.config import Config

__all__ = ["Agent", "Config", "__version__"]
