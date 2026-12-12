package com.richard.pixlog.ui.screen.setting

import android.os.Bundle
import androidx.fragment.app.Fragment
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import com.richard.pixlog.R
import com.facebook.react.ReactFragment

class SettingFragment : Fragment() {

    override fun onCreateView(
        inflater: LayoutInflater, container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View? {
        // Inflate the layout for this fragment
        return inflater.inflate(R.layout.fragment_setting, container, false)
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        // Hanya tambahkan fragment jika bukan merupakan pemulihan state (restore)
        if (savedInstanceState == null) {
            val reactNativeFragment = ReactFragment.Builder()
                .setComponentName("SettingScreen")
                .setLaunchOptions(Bundle().apply { putString("message", "my value") })
                .build()

            childFragmentManager
                .beginTransaction()
                .replace(R.id.container_react, reactNativeFragment)
                .commit()
        }
    }

    companion object {
        /**
         * Factory method to create a new instance of this fragment.
         */
        @JvmStatic
        fun newInstance(): SettingFragment {
            return SettingFragment()
        }
    }
}