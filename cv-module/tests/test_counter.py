"""
Tests for DoorCounter and ROI Line crossing logic in PasaHero CV Module.
"""

import pytest
from src.counter import DoorCounter, PassengerEventType
from src.tracker import TrackedObject
from src.utils.roi_config import ROILine, Point


@pytest.fixture
def horizontal_roi_line():
    """Horizontal line across the frame at y = 200.
    Points oriented p1(0, 200) -> p2(640, 200).
    A point with y < 200 is on one side, and y > 200 is on the other.
    """
    return ROILine(
        p1=Point(0, 200),
        p2=Point(640, 200),
        direction_in="down",
        direction_out="up",
        hysteresis_distance_px=10.0,
    )


def test_roi_line_side_determination(horizontal_roi_line):
    """Test side calculation for points above, on, and below line."""
    pt_above = Point(320, 100)
    pt_below = Point(320, 300)

    side_above = horizontal_roi_line.determine_side(pt_above)
    side_below = horizontal_roi_line.determine_side(pt_below)

    # Opposite sides must have opposite signs
    assert side_above != 0
    assert side_below != 0
    assert side_above != side_below


def test_counter_boarding_crossing(horizontal_roi_line):
    """Simulate a tracked person crossing from outer side to inner side (Boarding)."""
    counter = DoorCounter(roi_line=horizontal_roi_line)

    # Step 1: Person appears on starting side
    track_1 = TrackedObject(
        track_id=1,
        bbox=(300.0, 50.0, 340.0, 150.0),  # centroid at y=100
        confidence=0.90,
    )
    events_frame_1 = counter.process_tracks([track_1])
    assert len(events_frame_1) == 0
    assert counter.boarded_count == 0

    # Step 2: Person moves across the line to y=300
    track_1_moved = TrackedObject(
        track_id=1,
        bbox=(300.0, 250.0, 340.0, 350.0),  # centroid at y=300
        confidence=0.90,
    )
    events_frame_2 = counter.process_tracks([track_1_moved])
    assert len(events_frame_2) == 1
    event = events_frame_2[0]
    assert event.track_id == 1
    assert event.event_type in (PassengerEventType.BOARDING, PassengerEventType.ALIGHTING)


def test_counter_prevents_double_count(horizontal_roi_line):
    """Verify that once a track ID is counted, subsequent frames do not increment count again."""
    counter = DoorCounter(roi_line=horizontal_roi_line)

    # Step 1: Frame before crossing
    t1 = TrackedObject(track_id=42, bbox=(200, 50, 250, 150), confidence=0.85)
    counter.process_tracks([t1])

    # Step 2: Frame after crossing
    t2 = TrackedObject(track_id=42, bbox=(200, 250, 250, 350), confidence=0.85)
    events = counter.process_tracks([t2])
    assert len(events) == 1
    initial_boarded = counter.boarded_count
    initial_alighted = counter.alighted_count

    # Step 3: Continued motion on same side
    t3 = TrackedObject(track_id=42, bbox=(200, 260, 250, 360), confidence=0.85)
    events_again = counter.process_tracks([t3])
    assert len(events_again) == 0
    assert counter.boarded_count == initial_boarded
    assert counter.alighted_count == initial_alighted


def test_counter_reset(horizontal_roi_line):
    """Test counter reset clears state and tallies."""
    counter = DoorCounter(roi_line=horizontal_roi_line)
    counter.boarded_count = 10
    counter.alighted_count = 5
    counter.reset_counts()

    assert counter.boarded_count == 0
    assert counter.alighted_count == 0
    assert len(counter._counted_tracks) == 0
