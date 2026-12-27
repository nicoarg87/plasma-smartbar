// SPDX-License-Identifier: MIT
// Private KWin v6.3.6 integration experiment; never included in SmartBar packages.
// No input filter, subscription, permission or client-side decoration provider is added.
#pragma once

#include "core/inputdevice.h"
#include "input.h"
#include "input_event.h"
#include "kwin_export.h"
#include "window.h"
#include "workspace.h"

#include <KDecoration3/Decoration>
#include <QApplication>
#include <QCoreApplication>
#include <QPointer>
#include <functional>
#include <utility>

namespace KWin
{
// Only the private integration test installs this in-process provider.
// It resolves a destination, not input. Production selection/IPC is intentionally absent.
using SmartbarSsdTestSelector = std::function<QPointer<Window>(Window *, int)>;
KWIN_EXPORT void setSmartbarSsdTestSelector(SmartbarSsdTestSelector selector);

class SmartbarSsdTestOwner
{
public:
    void setSelector(SmartbarSsdTestSelector selector)
    {
        // A provider may disappear while a left release is still owed.
        m_selector = std::move(selector);
        if (ownerPresent() && m_claimed) {
            m_stopped = true;
        } else {
            reset();
        }
    }

    void arm(Window *window, PointerButtonEvent *event)
    {
        ownerPresent(); // Retire a transaction if its physical owner disappeared.
        if (!m_selector || !window || !event->device || m_claimed ||
            event->button != Qt::LeftButton || event->buttons != Qt::LeftButton ||
            event->modifiers != Qt::NoModifier || !window->isDecorated() || blockedFullscreen(window) ||
            window->decoration()->sectionUnderMouse() != Qt::TitleBarArea ||
            !window->smartbarSsdTestCanClaim()) {
            return;
        }
        m_origin = window;
        m_decoration = window->decoration();
        m_device = event->device;
        m_current = window;
        m_expectedFocus = workspace()->mostRecentlyActivatedWindow();
        m_pressPosition = event->position;
        m_geometry = window->frameGeometry();
    }

    bool motion(PointerMotionEvent *event, Window *moving)
    {
        if (!ownsDevice(event->device)) {
            return false;
        }
        if (!(event->buttons & Qt::LeftButton)) {
            reset();
            return false;
        }
        if (m_claimed) {
            if (event->buttons != Qt::LeftButton || event->modifiers != Qt::NoModifier) {
                m_stopped = true;
            }
            // No drag is propagated to the newly focused window for this owned press.
            return true;
        }
        const qreal distance = (event->position - m_pressPosition).manhattanLength();
        if (!m_origin || m_origin->isDeleted() || event->modifiers != Qt::NoModifier ||
            event->buttons != Qt::LeftButton ||
            (moving && moving != m_origin.data()) ||
            (moving == m_origin.data() && distance > 0) ||
            distance >= QApplication::startDragDistance()) {
            reset();
        }
        return false;
    }

    bool button(PointerButtonEvent *event)
    {
        if (!ownsDevice(event->device)) {
            return false;
        }
        if (event->button != Qt::LeftButton) {
            if (m_claimed) {
                m_stopped = true;
            } else {
                reset();
            }
            return false;
        }
        if (event->state == PointerButtonState::Pressed) {
            // A new physical press cannot inherit a stale transaction.
            reset();
            return false;
        }
        const bool consumed = m_claimed;
        const auto origin = m_origin;
        const auto decoration = m_decoration;
        reset();
        if (consumed && origin && decoration && !origin->isDeleted() &&
            origin->decoration() == decoration.data()) {
            // Pair the unaccepted native decoration press with its release,
            // never deliver that release to the window selected by the wheel.
            QMouseEvent release(QEvent::MouseButtonRelease,
                                event->position - origin->pos(), event->position,
                                Qt::LeftButton, event->buttons, event->modifiers);
            release.setTimestamp(std::chrono::duration_cast<std::chrono::milliseconds>(event->timestamp).count());
            QCoreApplication::sendEvent(decoration.data(), &release);
        }
        return consumed;
    }

    bool axis(PointerAxisEvent *event, Window *moving)
    {
        if (!ownsDevice(event->device)) {
            return false;
        }
        if (!(event->buttons & Qt::LeftButton)) {
            reset();
            return false;
        }
        const bool wheel = event->source == PointerAxisSource::Wheel &&
            event->orientation == Qt::Vertical && event->deltaV120 != 0;
        if (event->buttons != Qt::LeftButton || event->modifiers != Qt::NoModifier ||
            !m_selector || !eligible(m_current.data()) || !m_origin || m_origin->isDeleted() ||
            blockedFullscreen(m_origin.data()) || !m_origin->isDecorated() ||
            m_origin->decoration() != m_decoration.data() ||
            workspace()->mostRecentlyActivatedWindow() != m_expectedFocus.data()) {
            if (m_claimed) {
                m_stopped = true;
                return wheel;
            }
            reset();
            return false;
        }
        if (!wheel) {
            return false;
        }
        if (m_stopped) {
            return m_claimed;
        }
        // KWin/libinput uses positive downward; SO uses positive upward.
        const qint64 delta = -qint64(event->deltaV120);
        if (!m_claimed) {
            const QPointer<Window> alternative = m_selector(m_current.data(), delta > 0 ? 1 : -1);
            if ((moving && moving != m_origin.data()) ||
                m_origin->frameGeometry() != m_geometry ||
                m_origin->decoration() != m_decoration.data() ||
                !m_origin->smartbarSsdTestCanClaim() ||
                !eligible(alternative.data()) || alternative == m_current) {
                reset();
                return false;
            }
            if (!m_origin->smartbarSsdTestClaim()) {
                reset();
                return false;
            }
            m_claimed = true;
            m_expectedFocus = workspace()->mostRecentlyActivatedWindow();
        }
        // Use integer v120 units; callback resolves individual windows, not applications.
        const qint64 total = m_remainder + delta;
        const int steps = int(total / 120);
        m_remainder = total % 120;
        if (steps != 0) {
            QPointer<Window> target = m_selector(m_current.data(), steps);
            if (!eligible(target.data())) {
                m_stopped = true;
                return true;
            }
            workspace()->activateWindow(target.data());
            // Do not continue cycling on a focus request that was refused or superseded.
            if (!target || workspace()->mostRecentlyActivatedWindow() != target.data()) {
                m_stopped = true;
                return true;
            }
            m_current = target;
            m_expectedFocus = target;
        }
        return true;
    }

private:
    bool ownerPresent()
    {
        if (m_device && input()->devices().contains(m_device.data())) {
            return true;
        }
        // No polling or listener: validate registration at the next input/provider call.
        if (m_claimed || m_origin || m_device) {
            reset();
        }
        return false;
    }

    bool ownsDevice(InputDevice *device)
    {
        if (!ownerPresent()) {
            return false;
        }
        if (m_device.data() == device) {
            return true;
        }
        // Other pointers follow KWin's normal route. They cannot complete a
        // pending claim or extend one that is already owned.
        if (m_claimed) {
            m_stopped = true; // Still owe the original physical release.
        } else {
            reset();
        }
        return false;
    }

    // A requested transition is already incompatible with a titlebar gesture,
    // even before the Wayland client acknowledges its fullscreen configure.
    static bool blockedFullscreen(Window *window)
    {
        return window->isFullScreen() || window->isRequestedFullScreen();
    }

    static bool eligible(Window *window)
    {
        return window && workspace()->stackingOrder().contains(window) &&
            !window->isDeleted() && window->isClient() && !window->isSpecialWindow() &&
            window->wantsInput() && window->isOnCurrentDesktop() && window->isOnCurrentActivity() &&
            !blockedFullscreen(window);
    }

    void reset()
    {
        m_origin.clear();
        m_decoration.clear();
        m_device.clear();
        m_current.clear();
        m_expectedFocus.clear();
        m_remainder = 0;
        m_claimed = false;
        m_stopped = false;
    }

    SmartbarSsdTestSelector m_selector;
    QPointer<Window> m_origin;
    QPointer<KDecoration3::Decoration> m_decoration;
    QPointer<InputDevice> m_device;
    QPointer<Window> m_current;
    QPointer<Window> m_expectedFocus;
    QPointF m_pressPosition;
    QRectF m_geometry;
    qint64 m_remainder = 0;
    bool m_claimed = false;
    bool m_stopped = false;
};
} // namespace KWin
